import { Course } from "entities/Course";
import { FavoritePayload } from "features/User";
import $api_edu from "shared/api/api_edu";
import $api_users from "shared/api/api_users";
import { $api_auth } from "shared/lib/auth";
import { writeMustChangePassword } from "shared/lib/auth/password-change-required";
import { mapUsersMeToProfile } from "../lib/mapUsersMe";
import { AchievementList, Favorites, Notification, UserFilesList, UserGroupList, UserProfileData, UserServiceProfile, UsersMe } from "../types/user";


export const getUserInfo = async (id: number | null): Promise<UserProfileData> => {
  const response = await $api_users.get(`user/${id}/`)
  return response.data
};

/** GET users/api/v1/users/{user_id} — профиль по id из URL */
export const getUserByServiceId = async (
  userId: string
): Promise<UserProfileData> => {
  const response = await $api_auth.get<UserServiceProfile>(`users/${userId}`);
  return mapUsersMeToProfile(response.data);
};

export const getCurrentUser = async (): Promise<UsersMe> => {
  const response = await $api_auth.get("users/me");
  return response.data;
};

/**
 * GET users/me и синхронизация флага принудительной смены пароля.
 * Источник правды — именно /me (не ответ PATCH и не локальный state).
 */
export const getCurrentUserAndSyncPasswordFlag = async (): Promise<UsersMe> => {
  const me = await getCurrentUser();
  writeMustChangePassword(me.must_change_password === true);
  return me;
};

export type PatchCurrentUserBody = {
  email?: string;
  first_name?: string;
  last_name?: string;
  middle_name?: string;
  phone_number?: string;
};

/** PATCH users/me — тот же контракт, что в unet */
export const patchCurrentUser = async (
  body: PatchCurrentUserBody
): Promise<UsersMe> => {
  const response = await $api_auth.patch<UsersMe>("users/me", body);
  return response.data;
};

export type ChangePasswordBody = {
  current_password: string;
  new_password: string;
};

/** POST users/me/password — тот же контракт, что в unet */
export const changePassword = async (
  body: ChangePasswordBody
): Promise<void> => {
  await $api_auth.post("users/me/password", body);
};

export const getUserFiles = async (id: number | null): Promise<UserFilesList[]> => {
  const response = await $api_users.get(`files/${id}/`)
  return response.data
};

export const getUserTeam = async (group: string | null): Promise<UserGroupList[]> => {
  const response = await $api_users.get(`my-team/${group}/`)
  return response.data
};

export const getRegistrationList = async (): Promise<Course[]> => {
  const response = await $api_edu.get(`list-course-register/`);
  return response.data;
};

export const registerToCourse = async (courseId: string) => {
  const response = await $api_users.post(`registration-course/`, {
    course_id: courseId,
  });
  return response.data;
};

export const getUserAchievements = async (): Promise<AchievementList> => {
  const response = await $api_users.get('api/v1/achievements/')
  return response.data
};

import $api_notification from "shared/api/api_notification";

export const getUserNotifications = async (): Promise<Notification[]> => {
  const response = await $api_notification.get("notifications/");
  return response.data;
};

export const markNotificationAsRead = async (id: string) => {
  const response = await $api_notification.patch(`notifications/${id}/`, { status: true });
  return response.data;
};

export const getUserFavorites = async (): Promise<Favorites> => {
  const response = await $api_users.get('favorites/')
  return response.data
};

export const createFavoriteSubject = async (data: FavoritePayload) => {
  const response = await $api_users.post(`favorites/`, data);
  return response.data;
};

export const editUserDetails = async (id: number | null, data: any) => {
  const response = await $api_users.patch(`user/${id}/`, data);
  return response.data;
};

export const deleteFavoriteSubject = async ({ id, type }: { id: string; type: "course" | "theme" }) => {
  const response = await $api_users.delete(`favorites/?type=${type}&id=${id}`);
  return response.data;
};

