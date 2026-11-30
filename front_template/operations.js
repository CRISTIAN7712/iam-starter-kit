export const OPERATIONS = [
  {
    "key": "POST /api/v1/auth/login",
    "name": "Iniciar sesión",
    "group": "auth",
    "path": "/api/v1/auth/login",
    "method": "POST",
    "permissions": [],
    "superOnly": false,
    "params": [],
    "body": [
      {
        "name": "identifier",
        "required": true,
        "type": "string",
        "maxLength": 254,
        "minLength": 0
      },
      {
        "name": "password",
        "required": true,
        "type": "string",
        "maxLength": 72,
        "minLength": 1
      }
    ],
    "description": ""
  },
  {
    "key": "POST /api/v1/auth/refresh",
    "name": "Renovar sesión",
    "group": "auth",
    "path": "/api/v1/auth/refresh",
    "method": "POST",
    "permissions": [],
    "superOnly": false,
    "params": [],
    "body": [
      {
        "name": "refreshToken",
        "required": true,
        "type": "string",
        "minLength": 1,
        "pattern": "[A-Za-z0-9_-]{43}"
      }
    ],
    "description": ""
  },
  {
    "key": "POST /api/v1/auth/logout",
    "name": "Cerrar sesión",
    "group": "auth",
    "path": "/api/v1/auth/logout",
    "method": "POST",
    "permissions": [],
    "superOnly": false,
    "params": [],
    "body": [],
    "description": ""
  },
  {
    "key": "POST /api/v1/auth/logout-all",
    "name": "Cerrar todas mis sesiones",
    "group": "auth",
    "path": "/api/v1/auth/logout-all",
    "method": "POST",
    "permissions": [],
    "superOnly": false,
    "params": [],
    "body": [],
    "description": ""
  },
  {
    "key": "POST /api/v1/auth/change-password",
    "name": "Cambiar contraseña",
    "group": "auth",
    "path": "/api/v1/auth/change-password",
    "method": "POST",
    "permissions": [],
    "superOnly": false,
    "params": [],
    "body": [
      {
        "name": "currentPassword",
        "required": true,
        "type": "string",
        "maxLength": 72,
        "minLength": 1
      },
      {
        "name": "password",
        "required": true,
        "type": "string",
        "maxLength": 72,
        "minLength": 0
      },
      {
        "name": "confirmation",
        "required": true,
        "type": "string",
        "maxLength": 72,
        "minLength": 0
      }
    ],
    "description": ""
  },
  {
    "key": "POST /api/v1/auth/register",
    "name": "Registrar usuario",
    "group": "auth",
    "path": "/api/v1/auth/register",
    "method": "POST",
    "permissions": [
      "USER_CREATE"
    ],
    "superOnly": true,
    "params": [],
    "body": [
      {
        "name": "firstName",
        "required": true,
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      {
        "name": "lastName",
        "required": true,
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      {
        "name": "username",
        "required": true,
        "type": "string",
        "minLength": 1,
        "pattern": "[a-zA-Z0-9._-]{3,100}"
      },
      {
        "name": "email",
        "required": true,
        "type": "string",
        "format": "email",
        "maxLength": 254,
        "minLength": 0
      },
      {
        "name": "phone",
        "required": false,
        "type": "string",
        "maxLength": 40,
        "minLength": 0
      },
      {
        "name": "password",
        "required": true,
        "type": "string",
        "maxLength": 72,
        "minLength": 0
      },
      {
        "name": "confirmation",
        "required": true,
        "type": "string",
        "maxLength": 72,
        "minLength": 0
      }
    ],
    "description": "Requires the SUPER_ADMIN role and USER_CREATE permission"
  },
  {
    "key": "GET /api/v1/auth/me",
    "name": "Consultar mi cuenta",
    "group": "auth",
    "path": "/api/v1/auth/me",
    "method": "GET",
    "permissions": [],
    "superOnly": false,
    "params": [],
    "body": [],
    "description": ""
  },
  {
    "key": "GET /api/v1/auth/me/roles",
    "name": "Consultar mis roles",
    "group": "auth",
    "path": "/api/v1/auth/me/roles",
    "method": "GET",
    "permissions": [],
    "superOnly": false,
    "params": [],
    "body": [],
    "description": ""
  },
  {
    "key": "GET /api/v1/auth/me/permissions",
    "name": "Consultar mis permisos",
    "group": "auth",
    "path": "/api/v1/auth/me/permissions",
    "method": "GET",
    "permissions": [],
    "superOnly": false,
    "params": [],
    "body": [],
    "description": ""
  },
  {
    "key": "GET /api/v1/auth/sessions",
    "name": "Listar mis sesiones",
    "group": "auth",
    "path": "/api/v1/auth/sessions",
    "method": "GET",
    "permissions": [],
    "superOnly": false,
    "params": [
      {
        "name": "page",
        "location": "query",
        "required": false,
        "hint": "Zero-based page",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 0,
        "minimum": 0
      },
      {
        "name": "size",
        "location": "query",
        "required": false,
        "hint": "Page size",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 20,
        "maximum": 100,
        "minimum": 1
      }
    ],
    "body": [],
    "description": ""
  },
  {
    "key": "DELETE /api/v1/auth/sessions/{id}",
    "name": "Revocar mi sesión",
    "group": "auth",
    "path": "/api/v1/auth/sessions/{id}",
    "method": "DELETE",
    "permissions": [],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": ""
  },
  {
    "key": "GET /api/v1/users",
    "name": "Listar usuarios",
    "group": "users",
    "path": "/api/v1/users",
    "method": "GET",
    "permissions": [
      "USER_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "search",
        "location": "query",
        "required": false,
        "hint": "",
        "example": null,
        "type": "string"
      },
      {
        "name": "status",
        "location": "query",
        "required": false,
        "hint": "",
        "example": null,
        "type": "string",
        "enum": [
          "ACTIVE",
          "INACTIVE",
          "PENDING_VERIFICATION",
          "LOCKED",
          "SUSPENDED",
          "DELETED"
        ]
      },
      {
        "name": "role",
        "location": "query",
        "required": false,
        "hint": "",
        "example": null,
        "type": "string"
      },
      {
        "name": "sort",
        "location": "query",
        "required": false,
        "hint": "Sort as field,asc or field,desc. Fields: id, username, createdAt.",
        "example": "createdAt,desc",
        "type": "string"
      },
      {
        "name": "page",
        "location": "query",
        "required": false,
        "hint": "Zero-based page",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 0,
        "minimum": 0
      },
      {
        "name": "size",
        "location": "query",
        "required": false,
        "hint": "Page size",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 20,
        "maximum": 100,
        "minimum": 1
      }
    ],
    "body": [],
    "description": "Required permission: `USER_READ`"
  },
  {
    "key": "POST /api/v1/users",
    "name": "Crear usuario",
    "group": "users",
    "path": "/api/v1/users",
    "method": "POST",
    "permissions": [
      "USER_CREATE"
    ],
    "superOnly": true,
    "params": [],
    "body": [
      {
        "name": "firstName",
        "required": true,
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      {
        "name": "lastName",
        "required": true,
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      {
        "name": "username",
        "required": true,
        "type": "string",
        "minLength": 1,
        "pattern": "[a-zA-Z0-9._-]{3,100}"
      },
      {
        "name": "email",
        "required": true,
        "type": "string",
        "format": "email",
        "maxLength": 254,
        "minLength": 0
      },
      {
        "name": "phone",
        "required": false,
        "type": "string",
        "maxLength": 40,
        "minLength": 0
      },
      {
        "name": "password",
        "required": true,
        "type": "string",
        "maxLength": 72,
        "minLength": 0
      },
      {
        "name": "confirmation",
        "required": true,
        "type": "string",
        "maxLength": 72,
        "minLength": 0
      }
    ],
    "description": "Requires the SUPER_ADMIN role and USER_CREATE permission"
  },
  {
    "key": "GET /api/v1/users/{id}",
    "name": "Consultar usuario",
    "group": "users",
    "path": "/api/v1/users/{id}",
    "method": "GET",
    "permissions": [
      "USER_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `USER_READ`"
  },
  {
    "key": "PUT /api/v1/users/{id}",
    "name": "Editar perfil",
    "group": "users",
    "path": "/api/v1/users/{id}",
    "method": "PUT",
    "permissions": [
      "USER_UPDATE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [
      {
        "name": "firstName",
        "required": true,
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      {
        "name": "lastName",
        "required": true,
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      {
        "name": "username",
        "required": true,
        "type": "string",
        "minLength": 1,
        "pattern": "[A-Za-z0-9._-]{3,100}"
      },
      {
        "name": "email",
        "required": true,
        "type": "string",
        "format": "email",
        "maxLength": 254,
        "minLength": 0
      },
      {
        "name": "phone",
        "required": false,
        "type": "string",
        "maxLength": 40,
        "minLength": 0
      }
    ],
    "description": "Required permission: `USER_UPDATE`"
  },
  {
    "key": "DELETE /api/v1/users/{id}",
    "name": "Eliminar usuario",
    "group": "users",
    "path": "/api/v1/users/{id}",
    "method": "DELETE",
    "permissions": [
      "USER_DELETE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `USER_DELETE`"
  },
  {
    "key": "PATCH /api/v1/users/{id}/status",
    "name": "Cambiar estado",
    "group": "users",
    "path": "/api/v1/users/{id}/status",
    "method": "PATCH",
    "permissions": [
      "USER_CHANGE_STATUS"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [
      {
        "name": "status",
        "required": true,
        "type": "string",
        "enum": [
          "ACTIVE",
          "INACTIVE",
          "PENDING_VERIFICATION",
          "LOCKED",
          "SUSPENDED",
          "DELETED"
        ]
      }
    ],
    "description": "Required permission: `USER_CHANGE_STATUS`"
  },
  {
    "key": "POST /api/v1/users/{id}/restore",
    "name": "Restaurar usuario",
    "group": "users",
    "path": "/api/v1/users/{id}/restore",
    "method": "POST",
    "permissions": [
      "USER_DELETE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `USER_DELETE`"
  },
  {
    "key": "POST /api/v1/users/{id}/unlock",
    "name": "Desbloquear usuario",
    "group": "users",
    "path": "/api/v1/users/{id}/unlock",
    "method": "POST",
    "permissions": [
      "USER_CHANGE_STATUS"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `USER_CHANGE_STATUS`"
  },
  {
    "key": "POST /api/v1/users/{id}/force-password-change",
    "name": "Exigir cambio de contraseña",
    "group": "users",
    "path": "/api/v1/users/{id}/force-password-change",
    "method": "POST",
    "permissions": [
      "USER_UPDATE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `USER_UPDATE`"
  },
  {
    "key": "GET /api/v1/users/{id}/roles",
    "name": "Consultar roles del usuario",
    "group": "users",
    "path": "/api/v1/users/{id}/roles",
    "method": "GET",
    "permissions": [
      "USER_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `USER_READ`"
  },
  {
    "key": "PUT /api/v1/users/{id}/roles",
    "name": "Reemplazar roles",
    "group": "users",
    "path": "/api/v1/users/{id}/roles",
    "method": "PUT",
    "permissions": [
      "USER_ASSIGN_ROLE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [
      {
        "name": "ids",
        "required": true,
        "type": "array",
        "items": {
          "type": "integer",
          "format": "int64",
          "exclusiveMinimum": 0
        },
        "maxItems": 100,
        "minItems": 0,
        "uniqueItems": true
      }
    ],
    "description": "Required permission: `USER_ASSIGN_ROLE`"
  },
  {
    "key": "POST /api/v1/users/{id}/roles/{roleId}",
    "name": "Asignar rol",
    "group": "users",
    "path": "/api/v1/users/{id}/roles/{roleId}",
    "method": "POST",
    "permissions": [
      "USER_ASSIGN_ROLE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      },
      {
        "name": "roleId",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `USER_ASSIGN_ROLE`"
  },
  {
    "key": "DELETE /api/v1/users/{id}/roles/{roleId}",
    "name": "Retirar rol",
    "group": "users",
    "path": "/api/v1/users/{id}/roles/{roleId}",
    "method": "DELETE",
    "permissions": [
      "USER_ASSIGN_ROLE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      },
      {
        "name": "roleId",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `USER_ASSIGN_ROLE`"
  },
  {
    "key": "GET /api/v1/users/{id}/permissions",
    "name": "Consultar permisos del usuario",
    "group": "users",
    "path": "/api/v1/users/{id}/permissions",
    "method": "GET",
    "permissions": [
      "USER_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `USER_READ`"
  },
  {
    "key": "GET /api/v1/users/{id}/sessions",
    "name": "Consultar sesiones del usuario",
    "group": "users",
    "path": "/api/v1/users/{id}/sessions",
    "method": "GET",
    "permissions": [
      "SESSION_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      },
      {
        "name": "page",
        "location": "query",
        "required": false,
        "hint": "Zero-based page",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 0,
        "minimum": 0
      },
      {
        "name": "size",
        "location": "query",
        "required": false,
        "hint": "Page size",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 20,
        "maximum": 100,
        "minimum": 1
      }
    ],
    "body": [],
    "description": "Required permission: `SESSION_READ`"
  },
  {
    "key": "DELETE /api/v1/users/{id}/sessions",
    "name": "Revocar sesiones del usuario",
    "group": "users",
    "path": "/api/v1/users/{id}/sessions",
    "method": "DELETE",
    "permissions": [
      "SESSION_REVOKE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `SESSION_REVOKE`"
  },
  {
    "key": "GET /api/v1/roles",
    "name": "Listar roles",
    "group": "roles",
    "path": "/api/v1/roles",
    "method": "GET",
    "permissions": [
      "ROLE_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "search",
        "location": "query",
        "required": false,
        "hint": "",
        "example": null,
        "type": "string"
      },
      {
        "name": "sort",
        "location": "query",
        "required": false,
        "hint": "Sort as field,asc or field,desc. Fields: id, name, code, createdAt.",
        "example": "name,asc",
        "type": "string"
      },
      {
        "name": "page",
        "location": "query",
        "required": false,
        "hint": "Zero-based page",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 0,
        "minimum": 0
      },
      {
        "name": "size",
        "location": "query",
        "required": false,
        "hint": "Page size",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 20,
        "maximum": 100,
        "minimum": 1
      }
    ],
    "body": [],
    "description": "Required permission: `ROLE_READ`"
  },
  {
    "key": "POST /api/v1/roles",
    "name": "Crear rol",
    "group": "roles",
    "path": "/api/v1/roles",
    "method": "POST",
    "permissions": [
      "ROLE_CREATE"
    ],
    "superOnly": false,
    "params": [],
    "body": [
      {
        "name": "name",
        "required": true,
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      {
        "name": "code",
        "required": true,
        "type": "string",
        "minLength": 1,
        "pattern": "[A-Z][A-Z0-9_]{1,79}"
      },
      {
        "name": "description",
        "required": false,
        "type": "string",
        "maxLength": 500,
        "minLength": 0
      }
    ],
    "description": "Required permission: `ROLE_CREATE`"
  },
  {
    "key": "GET /api/v1/roles/{id}",
    "name": "Consultar rol",
    "group": "roles",
    "path": "/api/v1/roles/{id}",
    "method": "GET",
    "permissions": [
      "ROLE_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `ROLE_READ`"
  },
  {
    "key": "PUT /api/v1/roles/{id}",
    "name": "Editar rol",
    "group": "roles",
    "path": "/api/v1/roles/{id}",
    "method": "PUT",
    "permissions": [
      "ROLE_UPDATE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [
      {
        "name": "name",
        "required": true,
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      {
        "name": "code",
        "required": true,
        "type": "string",
        "minLength": 1,
        "pattern": "[A-Z][A-Z0-9_]{1,79}"
      },
      {
        "name": "description",
        "required": false,
        "type": "string",
        "maxLength": 500,
        "minLength": 0
      }
    ],
    "description": "Required permission: `ROLE_UPDATE`"
  },
  {
    "key": "DELETE /api/v1/roles/{id}",
    "name": "Eliminar rol",
    "group": "roles",
    "path": "/api/v1/roles/{id}",
    "method": "DELETE",
    "permissions": [
      "ROLE_DELETE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `ROLE_DELETE`"
  },
  {
    "key": "PATCH /api/v1/roles/{id}/status",
    "name": "Cambiar estado del rol",
    "group": "roles",
    "path": "/api/v1/roles/{id}/status",
    "method": "PATCH",
    "permissions": [
      "ROLE_UPDATE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [
      {
        "name": "status",
        "required": true,
        "type": "string",
        "enum": [
          "ACTIVE",
          "INACTIVE",
          "PENDING_VERIFICATION",
          "LOCKED",
          "SUSPENDED",
          "DELETED"
        ]
      }
    ],
    "description": "Required permission: `ROLE_UPDATE`"
  },
  {
    "key": "GET /api/v1/roles/{id}/users",
    "name": "Listar usuarios del rol",
    "group": "roles",
    "path": "/api/v1/roles/{id}/users",
    "method": "GET",
    "permissions": [
      "ROLE_READ",
      "USER_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      },
      {
        "name": "sort",
        "location": "query",
        "required": false,
        "hint": "Sort as field,asc or field,desc. Fields: id, username, createdAt.",
        "example": "username,asc",
        "type": "string"
      },
      {
        "name": "page",
        "location": "query",
        "required": false,
        "hint": "Zero-based page",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 0,
        "minimum": 0
      },
      {
        "name": "size",
        "location": "query",
        "required": false,
        "hint": "Page size",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 20,
        "maximum": 100,
        "minimum": 1
      }
    ],
    "body": [],
    "description": "Required permissions: ROLE_READ and USER_READ"
  },
  {
    "key": "GET /api/v1/roles/{id}/permissions",
    "name": "Consultar permisos del rol",
    "group": "roles",
    "path": "/api/v1/roles/{id}/permissions",
    "method": "GET",
    "permissions": [
      "ROLE_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      },
      {
        "name": "sort",
        "location": "query",
        "required": false,
        "hint": "Sort as field,asc or field,desc. Fields: id, name, code, createdAt.",
        "example": "code,asc",
        "type": "string"
      },
      {
        "name": "page",
        "location": "query",
        "required": false,
        "hint": "Zero-based page",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 0,
        "minimum": 0
      },
      {
        "name": "size",
        "location": "query",
        "required": false,
        "hint": "Page size",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 20,
        "maximum": 100,
        "minimum": 1
      }
    ],
    "body": [],
    "description": "Required permission: `ROLE_READ`"
  },
  {
    "key": "PUT /api/v1/roles/{id}/permissions",
    "name": "Reemplazar permisos",
    "group": "roles",
    "path": "/api/v1/roles/{id}/permissions",
    "method": "PUT",
    "permissions": [
      "ROLE_ASSIGN_PERMISSION"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [
      {
        "name": "ids",
        "required": true,
        "type": "array",
        "items": {
          "type": "integer",
          "format": "int64",
          "exclusiveMinimum": 0
        },
        "maxItems": 100,
        "minItems": 0,
        "uniqueItems": true
      }
    ],
    "description": "Required permission: `ROLE_ASSIGN_PERMISSION`"
  },
  {
    "key": "POST /api/v1/roles/{id}/permissions/{permissionId}",
    "name": "Asignar permiso",
    "group": "roles",
    "path": "/api/v1/roles/{id}/permissions/{permissionId}",
    "method": "POST",
    "permissions": [
      "ROLE_ASSIGN_PERMISSION"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      },
      {
        "name": "permissionId",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `ROLE_ASSIGN_PERMISSION`"
  },
  {
    "key": "DELETE /api/v1/roles/{id}/permissions/{permissionId}",
    "name": "Retirar permiso",
    "group": "roles",
    "path": "/api/v1/roles/{id}/permissions/{permissionId}",
    "method": "DELETE",
    "permissions": [
      "ROLE_ASSIGN_PERMISSION"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      },
      {
        "name": "permissionId",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `ROLE_ASSIGN_PERMISSION`"
  },
  {
    "key": "GET /api/v1/permissions",
    "name": "Listar permisos",
    "group": "permissions",
    "path": "/api/v1/permissions",
    "method": "GET",
    "permissions": [
      "PERMISSION_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "search",
        "location": "query",
        "required": false,
        "hint": "",
        "example": null,
        "type": "string"
      },
      {
        "name": "module",
        "location": "query",
        "required": false,
        "hint": "",
        "example": null,
        "type": "string"
      },
      {
        "name": "sort",
        "location": "query",
        "required": false,
        "hint": "Sort as field,asc or field,desc. Fields: id, name, code, createdAt.",
        "example": "code,asc",
        "type": "string"
      },
      {
        "name": "page",
        "location": "query",
        "required": false,
        "hint": "Zero-based page",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 0,
        "minimum": 0
      },
      {
        "name": "size",
        "location": "query",
        "required": false,
        "hint": "Page size",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 20,
        "maximum": 100,
        "minimum": 1
      }
    ],
    "body": [],
    "description": "Required permission: `PERMISSION_READ`"
  },
  {
    "key": "POST /api/v1/permissions",
    "name": "Crear permiso",
    "group": "permissions",
    "path": "/api/v1/permissions",
    "method": "POST",
    "permissions": [
      "PERMISSION_CREATE"
    ],
    "superOnly": false,
    "params": [],
    "body": [
      {
        "name": "name",
        "required": true,
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      {
        "name": "code",
        "required": true,
        "type": "string",
        "minLength": 1,
        "pattern": "[A-Z][A-Z0-9_]{1,79}"
      },
      {
        "name": "description",
        "required": false,
        "type": "string",
        "maxLength": 500,
        "minLength": 0
      },
      {
        "name": "module",
        "required": true,
        "type": "string",
        "minLength": 1,
        "pattern": "[a-z][a-z0-9_-]{0,79}"
      }
    ],
    "description": "Required permission: `PERMISSION_CREATE`"
  },
  {
    "key": "GET /api/v1/permissions/{id}",
    "name": "Consultar permiso",
    "group": "permissions",
    "path": "/api/v1/permissions/{id}",
    "method": "GET",
    "permissions": [
      "PERMISSION_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `PERMISSION_READ`"
  },
  {
    "key": "PUT /api/v1/permissions/{id}",
    "name": "Editar permiso",
    "group": "permissions",
    "path": "/api/v1/permissions/{id}",
    "method": "PUT",
    "permissions": [
      "PERMISSION_UPDATE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [
      {
        "name": "name",
        "required": true,
        "type": "string",
        "maxLength": 100,
        "minLength": 0
      },
      {
        "name": "code",
        "required": true,
        "type": "string",
        "minLength": 1,
        "pattern": "[A-Z][A-Z0-9_]{1,79}"
      },
      {
        "name": "description",
        "required": false,
        "type": "string",
        "maxLength": 500,
        "minLength": 0
      },
      {
        "name": "module",
        "required": true,
        "type": "string",
        "minLength": 1,
        "pattern": "[a-z][a-z0-9_-]{0,79}"
      }
    ],
    "description": "Required permission: `PERMISSION_UPDATE`"
  },
  {
    "key": "DELETE /api/v1/permissions/{id}",
    "name": "Eliminar permiso",
    "group": "permissions",
    "path": "/api/v1/permissions/{id}",
    "method": "DELETE",
    "permissions": [
      "PERMISSION_DELETE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: `PERMISSION_DELETE`"
  },
  {
    "key": "PATCH /api/v1/permissions/{id}/status",
    "name": "Cambiar estado del permiso",
    "group": "permissions",
    "path": "/api/v1/permissions/{id}/status",
    "method": "PATCH",
    "permissions": [
      "PERMISSION_UPDATE"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [
      {
        "name": "status",
        "required": true,
        "type": "string",
        "enum": [
          "ACTIVE",
          "INACTIVE",
          "PENDING_VERIFICATION",
          "LOCKED",
          "SUSPENDED",
          "DELETED"
        ]
      }
    ],
    "description": "Required permission: `PERMISSION_UPDATE`"
  },
  {
    "key": "GET /api/v1/permissions/modules",
    "name": "Listar módulos",
    "group": "permissions",
    "path": "/api/v1/permissions/modules",
    "method": "GET",
    "permissions": [
      "PERMISSION_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "sort",
        "location": "query",
        "required": false,
        "hint": "Sort as field,asc or field,desc. Fields: module.",
        "example": "module,asc",
        "type": "string"
      },
      {
        "name": "page",
        "location": "query",
        "required": false,
        "hint": "Zero-based page",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 0,
        "minimum": 0
      },
      {
        "name": "size",
        "location": "query",
        "required": false,
        "hint": "Page size",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 20,
        "maximum": 100,
        "minimum": 1
      }
    ],
    "body": [],
    "description": "Required permission: `PERMISSION_READ`"
  },
  {
    "key": "GET /api/v1/permissions/{id}/roles",
    "name": "Consultar roles del permiso",
    "group": "permissions",
    "path": "/api/v1/permissions/{id}/roles",
    "method": "GET",
    "permissions": [
      "PERMISSION_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      },
      {
        "name": "sort",
        "location": "query",
        "required": false,
        "hint": "Sort as field,asc or field,desc. Fields: id, name, code, createdAt.",
        "example": "name,asc",
        "type": "string"
      },
      {
        "name": "page",
        "location": "query",
        "required": false,
        "hint": "Zero-based page",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 0,
        "minimum": 0
      },
      {
        "name": "size",
        "location": "query",
        "required": false,
        "hint": "Page size",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 20,
        "maximum": 100,
        "minimum": 1
      }
    ],
    "body": [],
    "description": "Required permission: `PERMISSION_READ`"
  },
  {
    "key": "GET /api/v1/audit",
    "name": "Listar eventos",
    "group": "audit",
    "path": "/api/v1/audit",
    "method": "GET",
    "permissions": [
      "AUDIT_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "location": "query",
        "name": "userId",
        "required": false,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      },
      {
        "location": "query",
        "name": "action",
        "required": false,
        "type": "string",
        "maxLength": 80,
        "minLength": 0
      },
      {
        "location": "query",
        "name": "resourceType",
        "required": false,
        "type": "string",
        "maxLength": 80,
        "minLength": 0
      },
      {
        "location": "query",
        "name": "result",
        "required": false,
        "type": "string",
        "maxLength": 24,
        "minLength": 0
      },
      {
        "location": "query",
        "name": "from",
        "required": false,
        "type": "string",
        "format": "date-time"
      },
      {
        "location": "query",
        "name": "to",
        "required": false,
        "type": "string",
        "format": "date-time"
      },
      {
        "name": "sort",
        "location": "query",
        "required": false,
        "hint": "Sort as field,asc or field,desc. Fields: id, action, createdAt.",
        "example": "createdAt,desc",
        "type": "string"
      },
      {
        "name": "page",
        "location": "query",
        "required": false,
        "hint": "Zero-based page",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 0,
        "minimum": 0
      },
      {
        "name": "size",
        "location": "query",
        "required": false,
        "hint": "Page size",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 20,
        "maximum": 100,
        "minimum": 1
      }
    ],
    "body": [],
    "description": "Required permission: AUDIT_READ"
  },
  {
    "key": "GET /api/v1/audit/{id}",
    "name": "Consultar evento",
    "group": "audit",
    "path": "/api/v1/audit/{id}",
    "method": "GET",
    "permissions": [
      "AUDIT_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "id",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      }
    ],
    "body": [],
    "description": "Required permission: AUDIT_READ"
  },
  {
    "key": "GET /api/v1/audit/user/{userId}",
    "name": "Consultar eventos por usuario",
    "group": "audit",
    "path": "/api/v1/audit/user/{userId}",
    "method": "GET",
    "permissions": [
      "AUDIT_READ"
    ],
    "superOnly": false,
    "params": [
      {
        "name": "userId",
        "location": "path",
        "required": true,
        "hint": "",
        "example": null,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      },
      {
        "name": "sort",
        "location": "query",
        "required": false,
        "hint": "Sort as field,asc or field,desc. Fields: id, action, createdAt.",
        "example": "createdAt,desc",
        "type": "string"
      },
      {
        "name": "page",
        "location": "query",
        "required": false,
        "hint": "Zero-based page",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 0,
        "minimum": 0
      },
      {
        "name": "size",
        "location": "query",
        "required": false,
        "hint": "Page size",
        "example": null,
        "type": "integer",
        "format": "int32",
        "default": 20,
        "maximum": 100,
        "minimum": 1
      }
    ],
    "body": [],
    "description": "Required permission: AUDIT_READ"
  },
  {
    "key": "GET /api/v1/audit/export",
    "name": "Exportar auditoría",
    "group": "audit",
    "path": "/api/v1/audit/export",
    "method": "GET",
    "permissions": [
      "AUDIT_EXPORT"
    ],
    "superOnly": false,
    "params": [
      {
        "location": "query",
        "name": "userId",
        "required": false,
        "type": "integer",
        "format": "int64",
        "exclusiveMinimum": 0
      },
      {
        "location": "query",
        "name": "action",
        "required": false,
        "type": "string",
        "maxLength": 80,
        "minLength": 0
      },
      {
        "location": "query",
        "name": "resourceType",
        "required": false,
        "type": "string",
        "maxLength": 80,
        "minLength": 0
      },
      {
        "location": "query",
        "name": "result",
        "required": false,
        "type": "string",
        "maxLength": 24,
        "minLength": 0
      },
      {
        "location": "query",
        "name": "from",
        "required": false,
        "type": "string",
        "format": "date-time"
      },
      {
        "location": "query",
        "name": "to",
        "required": false,
        "type": "string",
        "format": "date-time"
      }
    ],
    "body": [],
    "description": "Required permission: AUDIT_EXPORT. Returns at most 1000 rows."
  }
];
