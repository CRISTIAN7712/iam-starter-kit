package com.example.security_template;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.Map;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.*;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.junit.jupiter.*;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.*;

@SpringBootTest(
        properties = {
            "app.security.bootstrap.enabled=true",
            "app.security.bootstrap.admin-email=admin@example.test",
            "app.security.bootstrap.admin-username=root_admin",
            "app.security.bootstrap.admin-password=Integration fixtures only 304!",
        })
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
class SecurityTemplateApplicationTests {
    private static final String AUTH = "/api/v1/auth";
    private static final String API = "/api/v1";
    private static final String ADMIN_PASSWORD = "Integration fixtures only 304!";
    private static final String USER_PASSWORD = "Integration user only 918!";

    @Container @ServiceConnection
    static final PostgreSQLContainer DATABASE = new PostgreSQLContainer("postgres:17");

    private static final java.util.concurrent.atomic.AtomicInteger SIMULATED_CLIENT =
            new java.util.concurrent.atomic.AtomicInteger();

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcClient jdbc;

    @Test
    void protectsAnonymousResourcesAndRestrictsCors() throws Exception {
        mvc.perform(get(API + "/users"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        mvc.perform(
                        options(AUTH + "/login")
                                .header("Origin", "http://localhost:3000")
                                .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:3000"));
        mvc.perform(
                        options(AUTH + "/login")
                                .header("Origin", "https://other.example")
                                .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden());
    }

    @Test
    void rotatesRefreshAndRevokesSessionOnReuse() throws Exception {
        var original = login("root_admin", ADMIN_PASSWORD);
        getWith(AUTH + "/me", access(original))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.passwordHash").doesNotExist());
        var refreshed =
                data(call(post(AUTH + "/refresh"), Map.of("refreshToken", refresh(original)), 200));
        assertThat(refresh(refreshed)).isNotEqualTo(refresh(original));
        call(post(AUTH + "/refresh"), Map.of("refreshToken", refresh(original)), 401);
        getWith(AUTH + "/me", access(refreshed)).andExpect(status().isUnauthorized());
        assertThat(
                        jdbc.sql("select count(*) from audit_logs where action = 'REFRESH_REUSE'")
                                .query(Long.class)
                                .single())
                .isPositive();
    }

    @Test
    void concurrentRefreshProducesOnlyOneResponseAndRevokesCompromisedSession() throws Exception {
        var original = login("root_admin", ADMIN_PASSWORD);
        var start = new CountDownLatch(1);
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            Callable<MvcResult> rotate =
                    () -> {
                        start.await();
                        return mvc.perform(
                                        post(AUTH + "/refresh")
                                                .contentType(MediaType.APPLICATION_JSON)
                                                .content(
                                                        json.writeValueAsString(
                                                                Map.of(
                                                                        "refreshToken",
                                                                        refresh(original)))))
                                .andReturn();
                    };
            var first = executor.submit(rotate);
            var second = executor.submit(rotate);
            start.countDown();
            var one = first.get(20, TimeUnit.SECONDS);
            var two = second.get(20, TimeUnit.SECONDS);
            assertThat(
                            java.util.List.of(
                                    one.getResponse().getStatus(), two.getResponse().getStatus()))
                    .containsExactlyInAnyOrder(200, 401);
            var winner = one.getResponse().getStatus() == 200 ? one : two;
            getWith(AUTH + "/me", access(data(winner))).andExpect(status().isUnauthorized());
        }
    }

    @Test
    void appliesPermissionRemovalImmediatelyAndRestrictsAccessToOtherSessions() throws Exception {
        var admin = access(login("root_admin", ADMIN_PASSWORD));
        register("dynamic_account");
        var account = login("dynamic_account", USER_PASSWORD);
        var bearer = access(account);
        getWith(API + "/users", bearer).andExpect(status().isForbidden());
        var subject =
                data(getWith(AUTH + "/me", bearer).andExpect(status().isOk()).andReturn())
                        .get("user")
                        .get("id")
                        .asLong();
        var role =
                data(call(
                                bearer(post(API + "/roles"), admin),
                                Map.of("name", "Test reader", "code", "TEST_READER"),
                                201))
                        .get("id")
                        .asLong();
        var permission =
                jdbc.sql("select id from permissions where code = 'USER_READ'")
                        .query(Long.class)
                        .single();
        mvc.perform(bearer(post(API + "/roles/" + role + "/permissions/" + permission), admin))
                .andExpect(status().isNoContent());
        mvc.perform(bearer(post(API + "/users/" + subject + "/roles/" + role), admin))
                .andExpect(status().isNoContent());
        getWith(API + "/users?status=ACTIVE&role=TEST_READER&sort=createdAt,desc", bearer)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].id").value(subject));
        assertThat(
                        data(getWith(API + "/roles/" + role + "/users", admin)
                                        .andExpect(status().isOk())
                                        .andReturn())
                                .size())
                .isEqualTo(1);
        long otherSession =
                data(getWith(AUTH + "/sessions", admin).andExpect(status().isOk()).andReturn())
                        .get(0)
                        .get("id")
                        .asLong();
        mvc.perform(bearer(delete(AUTH + "/sessions/" + otherSession), bearer))
                .andExpect(status().isNotFound());
        mvc.perform(bearer(delete(API + "/roles/" + role + "/permissions/" + permission), admin))
                .andExpect(status().isNoContent());
        getWith(API + "/users", bearer).andExpect(status().isForbidden());
        getWith(API + "/audit?result=SUCCESS", admin).andExpect(status().isOk());
    }

    @Test
    void protectsLastAdministratorAndSystemPermissions() throws Exception {
        var admin = access(login("root_admin", ADMIN_PASSWORD));
        long user =
                jdbc.sql("select id from users where username = 'root_admin'")
                        .query(Long.class)
                        .single();
        long sys =
                jdbc.sql("select id from roles where code = 'SUPER_ADMIN'")
                        .query(Long.class)
                        .single();
        mvc.perform(bearer(delete(API + "/users/" + user + "/roles/" + sys), admin))
                .andExpect(status().isConflict());
        mvc.perform(bearer(delete(API + "/users/" + user), admin)).andExpect(status().isConflict());
        mvc.perform(bearer(delete(API + "/roles/" + sys), admin)).andExpect(status().isConflict());
    }

    @Test
    void rejectsMassAssignmentAndPersistsFailedLogin() throws Exception {
        call(
                bearer(post(API + "/users"), access(login("root_admin", ADMIN_PASSWORD))),
                Map.of(
                        "firstName",
                        "Fixture",
                        "lastName",
                        "User",
                        "username",
                        "extra_field",
                        "email",
                        "extra@example.test",
                        "password",
                        USER_PASSWORD,
                        "confirmation",
                        USER_PASSWORD,
                        "emailVerified",
                        true),
                400);
        var unknown =
                call(
                        post(AUTH + "/login"),
                        Map.of("identifier", "unknown_account", "password", USER_PASSWORD),
                        401);
        var wrong =
                call(
                        post(AUTH + "/login"),
                        Map.of("identifier", "root_admin", "password", USER_PASSWORD),
                        401);
        assertThat(json.readTree(unknown.getResponse().getContentAsString()).get("code"))
                .isEqualTo(json.readTree(wrong.getResponse().getContentAsString()).get("code"));
        assertThat(
                        jdbc.sql("select count(*) from login_attempts where not successful")
                                .query(Long.class)
                                .single())
                .isGreaterThanOrEqualTo(2);
    }

    @Test
    void supportsAdministrativeProfileStatusAndSessionLifecycle() throws Exception {
        String admin = access(login("root_admin", ADMIN_PASSWORD));
        var input =
                Map.of(
                        "firstName",
                        "Managed",
                        "lastName",
                        "Account",
                        "username",
                        "managed_account",
                        "email",
                        "managed@example.test",
                        "password",
                        USER_PASSWORD,
                        "confirmation",
                        USER_PASSWORD);
        long uid = data(call(bearer(post(API + "/users"), admin), input, 201)).get("id").asLong();
        String path = API + "/users/" + uid;
        var temporary = login("managed_account", USER_PASSWORD);
        assertThat(temporary.get("mustChangePassword").asBoolean()).isTrue();
        getWith(AUTH + "/me", access(temporary)).andExpect(status().isForbidden());
        call(post(AUTH + "/refresh"), Map.of("refreshToken", refresh(temporary)), 401);
        String changed = "New managed fixture password!";
        call(
                bearer(post(AUTH + "/change-password"), access(temporary)),
                Map.of(
                        "currentPassword",
                        USER_PASSWORD,
                        "password",
                        changed,
                        "confirmation",
                        changed),
                204);
        getWith(AUTH + "/me", access(temporary)).andExpect(status().isUnauthorized());
        var active = login("managed_account", changed);
        call(
                bearer(put(path), admin),
                Map.of(
                        "firstName",
                        "Updated",
                        "lastName",
                        "Account",
                        "username",
                        "managed_account",
                        "email",
                        "updated@example.test"),
                200);
        getWith(AUTH + "/me", access(active)).andExpect(status().isUnauthorized());
        var privilegedView = login("updated@example.test", changed);
        getWith(path + "/sessions", admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));
        mvc.perform(bearer(delete(path + "/sessions"), admin)).andExpect(status().isNoContent());
        getWith(AUTH + "/me", access(privilegedView)).andExpect(status().isUnauthorized());
        call(bearer(patch(path + "/status"), admin), Map.of("status", "SUSPENDED"), 204);
        call(
                post(AUTH + "/login"),
                Map.of("identifier", "managed_account", "password", changed),
                401);
        mvc.perform(bearer(delete(path), admin)).andExpect(status().isNoContent());
        mvc.perform(bearer(post(path + "/restore"), admin)).andExpect(status().isNoContent());
        getWith(path, admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("INACTIVE"));
        call(bearer(patch(path + "/status"), admin), Map.of("status", "ACTIVE"), 204);
        mvc.perform(bearer(post(path + "/force-password-change"), admin))
                .andExpect(status().isNoContent());
        var forced = login("managed_account", changed);
        assertThat(forced.get("mustChangePassword").asBoolean()).isTrue();
        mvc.perform(bearer(post(AUTH + "/logout"), access(forced)))
                .andExpect(status().isNoContent());
    }

    @Test
    void blocksRepeatedFailuresAndCanUnlockAdministratively() throws Exception {
        register("locked_account");
        for (int attempt = 0; attempt < 5; attempt++) {
            call(
                    post(AUTH + "/login"),
                    Map.of("identifier", "locked_account", "password", "Wrong credential"),
                    401);
        }
        var blocked =
                call(
                        post(AUTH + "/login"),
                        Map.of("identifier", "locked_account", "password", USER_PASSWORD),
                        429);
        assertThat(blocked.getResponse().getHeader("Retry-After")).isNotBlank();
        long uid =
                jdbc.sql("select id from users where username = 'locked_account'")
                        .query(Long.class)
                        .single();
        String admin = access(login("root_admin", ADMIN_PASSWORD));
        getWith(API + "/users/" + uid, admin).andExpect(jsonPath("$.data.status").value("LOCKED"));
        mvc.perform(bearer(post(API + "/users/" + uid + "/unlock"), admin))
                .andExpect(status().isNoContent());
        login("locked_account", USER_PASSWORD);
    }

    @Test
    void managesCustomPermissionsAndRejectsPrivilegeEscalation() throws Exception {
        String admin = access(login("root_admin", ADMIN_PASSWORD));
        var permissions = API + "/permissions";
        var roles = API + "/roles";
        var permissionBody =
                Map.of("name", "Read inventory", "code", "INVENTORY_READ", "module", "inventory");
        long custom =
                data(call(bearer(post(permissions), admin), permissionBody, 201))
                        .get("id")
                        .asLong();
        String customPath = permissions + "/" + custom;
        call(bearer(put(customPath), admin), permissionBody, 200);
        getWith(permissions + "?module=inventory", admin)
                .andExpect(jsonPath("$.data[0].id").value(custom));
        getWith(permissions + "/modules", admin).andExpect(status().isOk());
        long editorRole =
                data(call(
                                bearer(post(roles), admin),
                                Map.of("name", "Delegate fixture", "code", "DELEGATE_FIXTURE"),
                                201))
                        .get("id")
                        .asLong();
        long assignment =
                jdbc.sql("select id from permissions where code = 'USER_ASSIGN_ROLE'")
                        .query(Long.class)
                        .single();
        call(
                bearer(put(roles + "/" + editorRole + "/permissions"), admin),
                Map.of("ids", java.util.List.of(assignment, custom)),
                204);
        getWith(customPath + "/roles", admin).andExpect(jsonPath("$.data[0].id").value(editorRole));
        mvc.perform(bearer(delete(customPath), admin)).andExpect(status().isConflict());

        register("delegate_account");
        long uid =
                jdbc.sql("select id from users where username = 'delegate_account'")
                        .query(Long.class)
                        .single();
        mvc.perform(bearer(post(API + "/users/" + uid + "/roles/" + editorRole), admin))
                .andExpect(status().isNoContent());
        String delegated = access(login("delegate_account", USER_PASSWORD));
        getWith(AUTH + "/me/permissions", delegated)
                .andExpect(jsonPath("$.data.length()").value(2));
        long auditor =
                jdbc.sql("select id from roles where code = 'AUDITOR'").query(Long.class).single();
        mvc.perform(bearer(post(API + "/users/" + uid + "/roles/" + auditor), delegated))
                .andExpect(status().isForbidden());
        call(bearer(patch(customPath + "/status"), admin), Map.of("active", false), 204);
        getWith(AUTH + "/me/permissions", delegated)
                .andExpect(jsonPath("$.data.length()").value(1));
        call(
                bearer(patch(roles + "/" + editorRole + "/status"), admin),
                Map.of("active", false),
                204);
        getWith(AUTH + "/me/permissions", delegated)
                .andExpect(jsonPath("$.data.length()").value(0));
        mvc.perform(bearer(delete(roles + "/" + editorRole), admin))
                .andExpect(status().isConflict());
        mvc.perform(bearer(delete(API + "/users/" + uid + "/roles/" + editorRole), admin))
                .andExpect(status().isNoContent());
        mvc.perform(bearer(delete(roles + "/" + editorRole), admin))
                .andExpect(status().isNoContent());
        mvc.perform(bearer(delete(customPath), admin)).andExpect(status().isNoContent());
    }

    @Test
    void combinesDistinctPermissionsAcrossMultipleActiveRoles() throws Exception {
        register("multi_role_account");
        String admin = access(login("root_admin", ADMIN_PASSWORD));
        long uid =
                jdbc.sql("select id from users where username = 'multi_role_account'")
                        .query(Long.class)
                        .single();
        long adminRole =
                jdbc.sql("select id from roles where code = 'ADMIN'").query(Long.class).single();
        long auditorRole =
                jdbc.sql("select id from roles where code = 'AUDITOR'").query(Long.class).single();
        call(
                bearer(put(API + "/users/" + uid + "/roles"), admin),
                Map.of("ids", java.util.List.of(adminRole, auditorRole)),
                204);
        String operator = access(login("multi_role_account", USER_PASSWORD));
        var result =
                getWith(AUTH + "/me/permissions", operator).andExpect(status().isOk()).andReturn();
        assertThat(data(result).valueStream().map(JsonNode::asString).toList())
                .containsExactlyInAnyOrder(
                        "USER_READ", "ROLE_READ", "PERMISSION_READ", "AUDIT_READ", "AUDIT_EXPORT");
        getWith(API + "/users", operator).andExpect(status().isOk());
        getWith(API + "/audit/export", operator).andExpect(status().isOk());
    }

    private void register(String username) throws Exception {
        String temporary = "Temporary fixture password 914!";
        call(
                bearer(post(API + "/users"), access(login("root_admin", ADMIN_PASSWORD))),
                accountInput(username, temporary),
                201);
        var login = login(username, temporary);
        call(
                bearer(post(AUTH + "/change-password"), access(login)),
                Map.of(
                        "currentPassword",
                        temporary,
                        "password",
                        USER_PASSWORD,
                        "confirmation",
                        USER_PASSWORD),
                204);
    }

    private Map<String, String> accountInput(String username, String password) {
        return Map.of(
                "firstName",
                "Fixture",
                "lastName",
                "User",
                "username",
                username,
                "email",
                username + "@example.test",
                "password",
                password,
                "confirmation",
                password);
    }

    @Test
    void onlySuperAdministratorsCanCreateAccounts() throws Exception {
        var input = accountInput("selected_account", USER_PASSWORD);
        call(post(AUTH + "/register"), input, 401);
        call(post(API + "/users"), input, 401);
        register("limited_creator");

        String admin = access(login("root_admin", ADMIN_PASSWORD));
        long roleId =
                data(call(
                                bearer(post(API + "/roles"), admin),
                                Map.of(
                                        "name",
                                        "Create permission only",
                                        "code",
                                        "CREATE_PERMISSION_ONLY"),
                                201))
                        .get("id")
                        .asLong();
        long permissionId =
                jdbc.sql("select id from permissions where code = 'USER_CREATE'")
                        .query(Long.class)
                        .single();
        long userId =
                jdbc.sql("select id from users where username = 'limited_creator'")
                        .query(Long.class)
                        .single();
        mvc.perform(bearer(post(API + "/roles/" + roleId + "/permissions/" + permissionId), admin))
                .andExpect(status().isNoContent());
        mvc.perform(bearer(post(API + "/users/" + userId + "/roles/" + roleId), admin))
                .andExpect(status().isNoContent());
        String operator = access(login("limited_creator", USER_PASSWORD));
        call(bearer(post(API + "/users"), operator), input, 403);
        call(bearer(post(AUTH + "/register"), operator), input, 403);
        var registered = data(call(bearer(post(AUTH + "/register"), admin), input, 201));
        assertThat(registered.get("mustChangePassword").asBoolean()).isTrue();
        assertThat(
                        jdbc.sql(
                                        """
                select jsonb_array_length(metadata->'roleIds') from audit_logs
                where action = 'USER_CREATED' and resource_id = :id
                """)
                                .param("id", registered.get("id").asLong())
                                .query(Integer.class)
                                .single())
                .isEqualTo(1);
    }

    @Test
    void automaticallyGrantsPermissionsInsertedInPostgresToSuperAdmin() throws Exception {
        String admin = access(login("root_admin", ADMIN_PASSWORD));
        jdbc.sql(
                        """
                insert into permissions(name, code, module, created_at, updated_at)
                values ('Database grant', 'DB_GRANT_FIXTURE', 'test', now(), now())
                """)
                .update();
        var result =
                getWith(AUTH + "/me/permissions", admin).andExpect(status().isOk()).andReturn();
        assertThat(data(result).valueStream().map(JsonNode::asString).toList())
                .contains("DB_GRANT_FIXTURE");
    }

    private JsonNode login(String identifier, String password) throws Exception {
        return data(
                call(
                        post(AUTH + "/login")
                                .with(
                                        request -> {
                                            request.setRemoteAddr(
                                                    "192.0.2."
                                                            + SIMULATED_CLIENT.incrementAndGet());
                                            return request;
                                        }),
                        Map.of("identifier", identifier, "password", password),
                        200));
    }

    private MvcResult call(MockHttpServletRequestBuilder request, Map<String, ?> body, int status)
            throws Exception {
        return mvc.perform(
                        request.contentType(MediaType.APPLICATION_JSON)
                                .content(json.writeValueAsString(body)))
                .andExpect(status().is(status))
                .andReturn();
    }

    private ResultActions getWith(String path, String token) throws Exception {
        return mvc.perform(bearer(get(path), token));
    }

    private MockHttpServletRequestBuilder bearer(
            MockHttpServletRequestBuilder request, String token) {
        return request.header("Authorization", "Bearer " + token);
    }

    private JsonNode data(MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsString()).get("data");
    }

    private String access(JsonNode data) {
        return data.get("accessToken").asString();
    }

    private String refresh(JsonNode data) {
        return data.get("refreshToken").asString();
    }
}
