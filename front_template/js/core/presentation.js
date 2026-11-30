export const captions = {
  id: "ID", userId: "ID de usuario", roleId: "ID del rol", permissionId: "ID del permiso", ids: "Identificadores",
  firstName: "Nombres", lastName: "Apellidos", username: "Usuario", email: "Correo electrónico",
  phone: "Teléfono", password: "Contraseña nueva", confirmation: "Confirmar contraseña",
  currentPassword: "Contraseña actual", name: "Nombre", code: "Código", module: "Módulo",
  description: "Descripción", active: "Activo", status: "Estado", search: "Buscar", role: "Código del rol",
  page: "Página (desde 0)", size: "Resultados por página", sort: "Orden", result: "Resultado",
  from: "Desde", to: "Hasta", action: "Acción", resourceType: "Tipo de recurso", resourceId: "ID del recurso",
  actorUserId: "ID del autor", createdAt: "Creación", updatedAt: "Actualización", lastLoginAt: "Último acceso",
  lastActivityAt: "Última actividad", expiresAt: "Expiración", ipAddress: "Dirección IP",
  userAgent: "Navegador", mustChangePassword: "Cambio de contraseña pendiente", protectedResource: "Protegido",
  emailVerified: "Correo verificado", metadata: "Metadatos"
};
export const statuses = {ACTIVE:"Activo", INACTIVE:"Inactivo", LOCKED:"Bloqueado", SUSPENDED:"Suspendido",
  DELETED:"Eliminado", PENDING_VERIFICATION:"Pendiente de activación", SUCCESS:"Éxito", FAILURE:"Fallido"};
export const passwordNames = new Set(["password", "confirmation", "currentPassword"]);

const auditActions = {
  AUTH_LOGIN:"Inicio de sesión",
  LOGIN:"Inicio de sesión",
  LOGOUT:"Cierre de sesión",
  LOGOUT_ALL:"Cierre de todas las sesiones",
  PASSWORD_CHANGED:"Contraseña actualizada",
  PASSWORD_CHANGE_FORCED:"Cambio de contraseña requerido",
  REFRESH_REUSE:"Reutilización de token",
  ROLE_PERMISSION_ASSIGNED:"Permisos del rol actualizados",
  ROLE_UPDATED:"Rol actualizado",
  USER_CREATED:"Usuario creado",
  USER_DELETED:"Usuario eliminado",
  USER_RESTORED:"Usuario restaurado",
  USER_REVOCATION:"Sesiones del usuario revocadas",
  USER_ROLE_ASSIGNED:"Roles del usuario actualizados",
  USER_STATUS_CHANGED:"Estado del usuario actualizado",
  USER_UNLOCKED:"Usuario desbloqueado",
  USER_UPDATED:"Usuario actualizado"
};

export function auditAction(code) {
  return Object.hasOwn(auditActions,code) ? auditActions[code] : code;
}