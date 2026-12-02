import { createFavoriteSubject, deleteFavoriteSubject, getUserInfo, registerToCourse } from './model/userAPI'
import { userQueries } from './model/userQueryFactory'
import UserProfile from './ui/UserProfile'
import {Favorites ,ResidesCourse,
    ResidesTheme , UserGroupList , UserProfileData,UserFilesList } from './types/user'
import UserBilling from './ui/UserBilling'
import {
  DEPARTMENT_PERMISSION,
  TECH_SUPPORT_PERMISSION,
  ANTIPLAGIAT_PERMISSION,
  ANTIPLAG_PERMISSION,
  LMS_BUGS_REPORT_PERMISSION,
  ADM_PERMISSIONS_ADMIN,
  ADM_HR_SERVICE_PERMISSION,
  ADM_SUPPORT_SERVICE_PERMISSION,
  ADM_COS_SERVICE_PERMISSION,
  ABITURIENT_PERMISSION_PREFIX,
  hasDepartmentAccess,
  hasAntiplagiatAccess,
  hasPermission,
  hasPermissionPrefix,
} from './lib/permissions'
import { useHasPermission, useHasAntiplagiatPermission, usePermissions } from './model/useHasPermission'
export type {Favorites ,ResidesCourse,
    ResidesTheme , UserGroupList ,UserProfileData,UserFilesList}
export { getUserInfo, userQueries ,UserProfile , registerToCourse , createFavoriteSubject,deleteFavoriteSubject,

    UserBilling,
    DEPARTMENT_PERMISSION,
    TECH_SUPPORT_PERMISSION,
    ANTIPLAGIAT_PERMISSION,
    ANTIPLAG_PERMISSION,
    LMS_BUGS_REPORT_PERMISSION,
    ADM_PERMISSIONS_ADMIN,
    ADM_HR_SERVICE_PERMISSION,
    ADM_SUPPORT_SERVICE_PERMISSION,
    ADM_COS_SERVICE_PERMISSION,
    ABITURIENT_PERMISSION_PREFIX,
    hasDepartmentAccess,
    hasAntiplagiatAccess,
    hasPermission,
    hasPermissionPrefix,
    useHasPermission,
    useHasAntiplagiatPermission,
    usePermissions,
}

