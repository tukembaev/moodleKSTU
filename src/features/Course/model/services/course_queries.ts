import { QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { registerToCourse } from 'entities/User';

import { createCourse, createTheme } from 'entities/Course';
import { apiErrorDetail } from 'entities/Course/lib/apiErrorDetail';
import { bindCourseStreams, createAnswer, createComment, createCourseAnnouncement, createCourseInviteLink, createCourseStudentGroup, createFAQ, createMaterial, createTextMaterial, deleteAnswer, deleteCourse, deleteCourseAnnouncement, deleteCourseInviteLink, deleteCourseStream, deleteCourseStudentGroup, deleteMaterial, deleteTheme, duplicateCourse, editCourseDetails, editCourseStudentGroup, editPermissionTheme, editTheme, finishCourse, likeComment, rateTheAnswerAndComment, removeStudentFromCourse, replyOnComment, setCourseAccess, setCourseArchive, setExtraPoints, updateCourseAnnouncement, updateTextMaterial } from 'entities/Course/model/services/courseAPI';
import { CreateAnnouncementPayload, CreateCourseInvitePayload, UpdateAnnouncementPayload } from 'entities/Course/model/types/course';
import { toast } from 'sonner';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppRoutes, RoutePath } from 'shared/config/routeConfig/routePath';
import i18n from "shared/config/i18n/i18n";
import { BindCourseStreamsPayload, CreateCoursePayload, CreateCourseStudentGroupPayload, CreateFAQPayload, CreateTextMaterialPayload, CreateThemePayload, EditCourseStudentGroupPayload, EditThemePayload, editDetailPayload, editPermissionPayload, FinishCourseFormPayload, RateAnswerPayload, SetCourseAccessPayload, UpdateTextMaterialPayload } from '../types/course_payload';

const MY_SUBMISSIONS_QUERY_KEY = ['course', 'my-submissions'] as const;
const COURSE_MATERIALS_QUERY_KEY = ['course', 'course-materials'] as const;
const COURSE_ANNOUNCEMENTS_QUERY_KEY = ['course', 'announcements'] as const;
const COURSE_FEED_QUERY_KEY = ['course', 'feed'] as const;
const COURSE_ALL_THEMES_QUERY_KEY = ['course', 'course-all-themes'] as const;
const COURSE_STUDENT_GROUPS_QUERY_KEY = ['course', 'student-groups'] as const;

const patchThemeLockedInList = (
  queryClient: QueryClient,
  themeId: string,
  locked: boolean
) => {
  queryClient.setQueriesData(
    { queryKey: COURSE_ALL_THEMES_QUERY_KEY },
    (old: { detail?: Array<{ id: string; locked: boolean }> } | undefined) => {
      if (!old?.detail) return old;
      return {
        ...old,
        detail: old.detail.map((task) =>
          task.id === themeId ? { ...task, locked } : task
        ),
      };
    }
  );
};

export const useRegistrateCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) => {
      const mutationPromise = registerToCourse(courseId);
      toast.promise(mutationPromise, {
        loading: i18n.t("Регистрируемся на курс..."),
        success: i18n.t("Регистрация на курс прошла успешно!"),
        // error: "Ошибка при регистрации. Попробуйте снова.",
      });
      return mutationPromise;
    },
    onError: (error) => {
      toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));

      console.log(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registration'] });
    },
  });
}

  export const useCreateCourse = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (data: CreateCoursePayload) => {
        const mutationPromise = createCourse(data);
        toast.promise(mutationPromise, {
          loading: i18n.t("Создаем курс..."),
          success: i18n.t("Создание курса прошло успешно!"),
          // error: "Ошибка при создании курса. Попробуйте снова.",
        });
        return mutationPromise;
      },
      onError: (error) => {
        toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));

        console.log(error.message);
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['course'] });

      },
    });
  };

  export const useDuplicateCourse = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (id: string) => {
        const mutationPromise = duplicateCourse(id);
        toast.promise(mutationPromise, {
          loading: i18n.t("Копируем курс со всеми темами и материалами..."),
          success: i18n.t("Курс успешно продублирован!"),
        });
        return mutationPromise;
      },
      onError: (error) => {
        toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Не удалось продублировать курс") }));
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['course'] });
      },
    });
  };

  export const useCreateFAQ = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (data: CreateFAQPayload) => {
        const mutationPromise = createFAQ(data);
        toast.promise(mutationPromise, {
          loading: i18n.t("Создаем FAQ..."),
          success: i18n.t("Создание FAQ прошло успешно!"),
          // error: "Ошибка при создании FAQ. Попробуйте снова.",
        });
        return mutationPromise;
      },
      onError: (error) => {
        toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));
        console.log(error.message);
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['faq'] });
      },
    });
  };

  export const useCreateMaterial = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (data: FormData) => {
        const mutationPromise = createMaterial(data);
        toast.promise(mutationPromise, {
          loading: i18n.t("Загружаем материал..."),
          success: i18n.t("Загрузка материала прошло успешно!"),
          error: (error) =>
            i18n.t("Ошибка: {{message}}", { message: apiErrorDetail(error) }),
        });
        return mutationPromise;
      },
      onError: () => {
        queryClient.invalidateQueries({ queryKey: COURSE_ALL_THEMES_QUERY_KEY, exact: false });
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['course','task-materials'], exact: false });
        queryClient.invalidateQueries({ queryKey: COURSE_MATERIALS_QUERY_KEY, exact: false });
        queryClient.invalidateQueries({ queryKey: COURSE_FEED_QUERY_KEY, exact: false });
      },
    });
  };

  const invalidateMaterials = (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: ['course','task-materials'], exact: false });
    queryClient.invalidateQueries({ queryKey: COURSE_FEED_QUERY_KEY, exact: false });
  };

  export const useCreateTextMaterial = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (data: CreateTextMaterialPayload) => {
        const mutationPromise = createTextMaterial(data);
        toast.promise(mutationPromise, {
          loading: i18n.t("Сохраняем текст..."),
          success: i18n.t("Текстовый материал сохранён"),
          error: (error) => apiErrorDetail(error, i18n.t("Не удалось сохранить текст")),
        });
        return mutationPromise;
      },
      onSuccess: () => invalidateMaterials(queryClient),
    });
  };

  export const useUpdateTextMaterial = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (data: UpdateTextMaterialPayload & { id: string }) => {
        const mutationPromise = updateTextMaterial(data.id, {
          description: data.description,
          content: data.content,
        });
        toast.promise(mutationPromise, {
          loading: i18n.t("Сохраняем изменения..."),
          success: i18n.t("Текст материала обновлён"),
          error: (error) => apiErrorDetail(error, i18n.t("Не удалось сохранить текст")),
        });
        return mutationPromise;
      },
      onSuccess: () => invalidateMaterials(queryClient),
    });
  };

  export const useCreateAnswer = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (data: FormData) => {
        const mutationPromise = createAnswer(data);
        toast.promise(mutationPromise, {
          loading: i18n.t("Загружаем вашу работу..."),
          success: i18n.t("Загрузка работы прошла успешно!"),
          error: (error) => apiErrorDetail(error, i18n.t("Не удалось загрузить работу")),
        });
        return mutationPromise;
      },
      onError: (error) => {
        console.log(error.message);
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['student-answer-task'], exact: false });
        queryClient.invalidateQueries({ queryKey: ['answer-task'], exact: false });
        queryClient.invalidateQueries({ queryKey: ['remarks'], exact: false });
        queryClient.invalidateQueries({ queryKey: MY_SUBMISSIONS_QUERY_KEY, exact: false });
      },
    });
  };
    export const useCreateTheme = () =>{
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (data: CreateThemePayload) => {
        const mutationPromise = createTheme(data);
        toast.promise(mutationPromise, {
          loading: i18n.t("Создаем тему..."),
          success: i18n.t("Создание темы прошло успешно!"),
          // error: "Ошибка при создании темы. Попробуйте снова.",
        });
        return mutationPromise;
      },
      onError: (error) => {
        toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));

        console.log(error.message);
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: COURSE_ALL_THEMES_QUERY_KEY, exact: false });
        queryClient.invalidateQueries({ queryKey: ['course', 'course-theme'], exact: false });
        queryClient.invalidateQueries({ queryKey: ['week', 'themes'], exact: false });
        queryClient.invalidateQueries({ queryKey: ['course', 'modules'], exact: false });
      },
    });
    }

    export const useRateAnswerAndComment = () => {
      const queryClient = useQueryClient();
      return useMutation({
        mutationFn: (data: RateAnswerPayload) => {
          if (!data.answer && !data.result && !(data.user && data.task)) {
            toast.warning(i18n.t("Студент не отвечал на задание, оценивание невозможно"));
            return Promise.reject("Нет ID ответа");
          }
          const mutationPromise = rateTheAnswerAndComment(data);
          toast.promise(mutationPromise, {
            loading: i18n.t("Оцениваем работу..."),
            success: i18n.t("Оценивание работы прошло успешно!"),
          });
          return mutationPromise;
        },
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ['table-perfomance'],
            exact: false,
          });
          queryClient.invalidateQueries({
            queryKey: ['answer-task'],
            exact: false,
          });
          queryClient.invalidateQueries({
            queryKey: ['student-answer-task'],
            exact: false,
          });
          queryClient.invalidateQueries({ queryKey: ['course', 'course-all-themes'] });
          queryClient.invalidateQueries({ queryKey: ['course', 'course-theme'] });
          queryClient.invalidateQueries({ queryKey: ['course', 'tests'] });
          queryClient.invalidateQueries({ queryKey: ['test'] });
          queryClient.invalidateQueries({ queryKey: ['statistics'], exact: false });
          queryClient.invalidateQueries({ queryKey: MY_SUBMISSIONS_QUERY_KEY, exact: false });
        },});
      
    };

      export const useChangePermission = () => {
        const queryClient = useQueryClient();
        return useMutation({
          mutationFn: ({
            id,
            data,
            themeLocked,
          }: {
            id: string;
            data: editPermissionPayload;
            themeLocked?: boolean;
          }) => {
            const mutationPromise =
              typeof themeLocked === "boolean"
                ? Promise.all([
                    editPermissionTheme(id, data),
                    editTheme(id, { locked: themeLocked }),
                  ])
                : editPermissionTheme(id, data);
            toast.promise(mutationPromise, {
              loading: i18n.t("Меняем доступ..."),
              success: i18n.t("Изменение доступа прошло успешно!"),
              // error: "Ошибка при изменении доступа. Попробуйте снова.",
            });
            return mutationPromise;
          },
          onError: (error) => {
        toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));

            console.log(error.message);
          },
          onSuccess: async (_data, { id, themeLocked }) => {
            if (typeof themeLocked === "boolean") {
              patchThemeLockedInList(queryClient, id, themeLocked);
            }
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ['course','course-theme'] }),
              queryClient.invalidateQueries({ queryKey: ['course', 'course-all-themes'], exact: false }),
              queryClient.invalidateQueries({ queryKey: ['answer-task'] }),
            ]);
            if (typeof themeLocked === "boolean") {
              patchThemeLockedInList(queryClient, id, themeLocked);
            }
          },
        });
      };

      export const useSetThemeAccessForAll = () => {
        const queryClient = useQueryClient();
        return useMutation({
          mutationFn: ({
            id,
            locked,
            users,
          }: {
            id: string;
            locked: boolean;
            users: number[];
          }) => {
            const mutationPromise = Promise.all([
              users.length > 0
                ? editPermissionTheme(id, { locked, users })
                : Promise.resolve(),
              editTheme(id, { locked }),
            ]);
            toast.promise(mutationPromise, {
              loading: locked
                ? i18n.t("Закрываем доступ всем...")
                : i18n.t("Открываем доступ всем..."),
              success: locked
                ? i18n.t("Доступ закрыт для всех студентов")
                : i18n.t("Доступ открыт для всех студентов"),
            });
            return mutationPromise;
          },
          onError: (error) => {
            toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));
          },
          onSuccess: async (_data, { id, locked }) => {
            patchThemeLockedInList(queryClient, id, locked);
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: COURSE_ALL_THEMES_QUERY_KEY, exact: false }),
              queryClient.invalidateQueries({ queryKey: ['course', 'course-theme'], exact: false }),
              queryClient.invalidateQueries({ queryKey: ['answer-task'] }),
            ]);
            patchThemeLockedInList(queryClient, id, locked);
          },
        });
      };

      const courseAccessErrorMessage = (error: unknown) => {
        if (axios.isAxiosError(error)) {
          const data = error.response?.data as
            | { detail?: unknown; invalid_users?: unknown }
            | undefined;
          if (Array.isArray(data?.invalid_users) && data.invalid_users.length > 0) {
            return i18n.t("Студенты не записаны на курс: {{users}}", { users: data.invalid_users.join(", ") });
          }
        }
        return apiErrorDetail(error, i18n.t("Не удалось изменить доступ к курсу"));
      };

      export const useSetCourseAccess = () => {
        const queryClient = useQueryClient();
        return useMutation({
          mutationFn: ({
            courseId,
            locked,
            users,
          }: SetCourseAccessPayload & { courseId: string }) => {
            const payload: SetCourseAccessPayload = { locked };
            if (users && users.length > 0) {
              payload.users = users;
            }
            const mutationPromise = setCourseAccess(courseId, payload);
            toast.promise(mutationPromise, {
              loading: locked
                ? i18n.t("Закрываем доступ ко всем темам...")
                : i18n.t("Открываем доступ ко всем темам..."),
              success: (data) => {
                if (data.themes_updated === 0) {
                  return i18n.t("На курсе нет тем — доступ не изменён");
                }
                if (data.applied_to_all_students) {
                  return locked
                    ? i18n.t("Доступ ко всем темам закрыт для всех студентов")
                    : i18n.t("Доступ ко всем темам открыт для всех студентов");
                }
                return locked
                  ? i18n.t("Доступ ко всем темам закрыт ({{count}})", { count: data.students_updated })
                  : i18n.t("Доступ ко всем темам открыт ({{count}})", { count: data.students_updated });
              },
            });
            return mutationPromise;
          },
          onError: (error) => {
            toast.error(i18n.t("Ошибка: {{message}}", { message: courseAccessErrorMessage(error) }));
          },
          onSuccess: async (_data, { courseId }) => {
            await Promise.all([
              queryClient.invalidateQueries({
                queryKey: COURSE_ALL_THEMES_QUERY_KEY,
                exact: false,
              }),
              queryClient.invalidateQueries({
                queryKey: ["course", "course-theme"],
                exact: false,
              }),
              queryClient.invalidateQueries({ queryKey: ["answer-task"] }),
              queryClient.invalidateQueries({
                queryKey: ["week", "themes"],
                exact: false,
              }),
              queryClient.invalidateQueries({
                queryKey: ["course", "task-materials"],
                exact: false,
              }),
              queryClient.invalidateQueries({
                queryKey: ["table-perfomance", courseId],
              }),
            ]);
          },
        });
      };

      export const useEditTheme = () => {
        const queryClient = useQueryClient();
        return useMutation({
          mutationFn: ({
            id,
            data,
            silent,
          }: {
            id: string;
            data: EditThemePayload;
            silent?: boolean;
          }) => {
            const mutationPromise = editTheme(id, data);
            if (!silent) {
              toast.promise(mutationPromise, {
                loading: i18n.t("Сохраняем тему..."),
                success: i18n.t("Тема успешно изменена!"),
              });
            }
            return mutationPromise;
          },
          onError: (error) => {
            toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Не удалось изменить тему") }));
          },
          onSuccess: async (_data, { id, data }) => {
            if (typeof data.locked === "boolean") {
              patchThemeLockedInList(queryClient, id, data.locked);
            }
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: COURSE_ALL_THEMES_QUERY_KEY, exact: false }),
              queryClient.invalidateQueries({ queryKey: ['course', 'course-theme'], exact: false }),
              queryClient.invalidateQueries({ queryKey: ['week', 'themes'], exact: false }),
              queryClient.invalidateQueries({ queryKey: ['course', 'task-materials'], exact: false }),
              queryClient.invalidateQueries({ queryKey: COURSE_MATERIALS_QUERY_KEY, exact: false }),
            ]);
            if (typeof data.locked === "boolean") {
              patchThemeLockedInList(queryClient, id, data.locked);
            }
          },
        });
      };

      export const useDeleteTheme = () => {
        const queryClient = useQueryClient();
        return useMutation({
          mutationFn: (id: string) => {
            const mutationPromise = deleteTheme(id).catch((error: unknown) => {
              if (axios.isAxiosError(error) && error.response?.status === 404) return undefined;
              throw error;
            });
            toast.promise(mutationPromise, {
              loading: i18n.t("Удаляем тему..."),
              success: i18n.t("Тема успешно удалена!"),
            });
            return mutationPromise;
          },
          onError: (error) => {
            toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Не удалось удалить тему") }));
          },
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['course', 'course-all-themes'], exact: false });
            queryClient.invalidateQueries({ queryKey: ['course', 'course-theme'], exact: false });
            queryClient.invalidateQueries({ queryKey: ['week', 'themes'], exact: false });
            queryClient.invalidateQueries({ queryKey: ['course', 'task-materials'], exact: false });
            queryClient.invalidateQueries({ queryKey: COURSE_MATERIALS_QUERY_KEY, exact: false });
          },
        });
      };

      export const useChangeDetails = () => {
        const queryClient = useQueryClient();
        return useMutation({
          mutationFn: ({ id, data }: { id: string; data: editDetailPayload }) => {
            const mutationPromise = editCourseDetails(id,data);
            toast.promise(mutationPromise, {
              loading: i18n.t("Меняем детали курса..."),
              success: i18n.t("Изменение информации о курсе прошло успешно!"),
              // error: "Ошибка при изменении информации о курсе. Попробуйте снова.",
            });
            return mutationPromise;
          },
          onError: (error) => {
        toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));

            console.log(error.message);
          },
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['course','course-theme'] });
            queryClient.invalidateQueries({ queryKey: ['course','course-all-themes'] });
            queryClient.invalidateQueries({ queryKey: ['course', 'modules'] });
            queryClient.invalidateQueries({ queryKey: ['course'], exact: true });
          },
        });
      };

      export const useSetCourseArchive = () => {
        const queryClient = useQueryClient();
        return useMutation({
          mutationFn: ({ id, archive }: { id: string; archive: boolean }) => {
            const mutationPromise = setCourseArchive(id, archive);
            toast.promise(mutationPromise, {
              loading: archive
                ? i18n.t("Отправляем курс в архив...")
                : i18n.t("Возвращаем курс из архива..."),
              success: archive
                ? i18n.t("Курс отправлен в архив и скрыт у всех")
                : i18n.t("Курс возвращён из архива"),
            });
            return mutationPromise;
          },
          onError: (error) => {
            toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Не удалось изменить архив курса") }));
          },
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['course'] });
          },
        });
      };

      type CourseListItem = { id: string };

      const dropCourseFromList = (
        courses: CourseListItem[] | undefined,
        courseId: string
      ) => courses?.filter((course) => course.id !== courseId);

      const patchCourseInList = (
        courses: CourseListItem[] | undefined,
        courseId: string,
        patch: Record<string, unknown>
      ) =>
        courses?.map((course) =>
          course.id === courseId ? { ...course, ...patch } : course
        );

      const patchCourseQueries = (
        queryClient: QueryClient,
        courseId: string,
        patch: Record<string, unknown>
      ) => {
        queryClient.setQueryData(['course'], (old: CourseListItem[] | undefined) =>
          patchCourseInList(old, courseId, patch)
        );
        queryClient.setQueryData(
          ['course', 'archive'],
          (old: CourseListItem[] | undefined) => patchCourseInList(old, courseId, patch)
        );
        queryClient.setQueriesData(
          { queryKey: COURSE_ALL_THEMES_QUERY_KEY },
          (old: (CourseListItem & Record<string, unknown>) | undefined) =>
            old?.id === courseId ? { ...old, ...patch } : old
        );
        queryClient.setQueriesData(
          { queryKey: ['course', 'modules'] },
          (old: (CourseListItem & Record<string, unknown>) | undefined) =>
            old?.id === courseId ? { ...old, ...patch } : old
        );
      };

      const deleteCourseErrorMessage = (error: unknown) => {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        if (status === 403) return i18n.t("Недостаточно прав для удаления курса");
        if (status === 404) return i18n.t("Курс уже удалён или не найден");
        return apiErrorDetail(error, i18n.t("Не удалось удалить курс"));
      };

      export const useDeleteCourse = () => {
        const queryClient = useQueryClient();
        const navigate = useNavigate();
        const location = useLocation();

        const goToCourseList = () => {
          if (location.pathname !== RoutePath[AppRoutes.COURSES]) {
            navigate(RoutePath[AppRoutes.COURSES]);
          }
        };

        return useMutation({
          mutationFn: (id: string) => {
            const mutationPromise = deleteCourse(id);
            toast.promise(mutationPromise, {
              loading: i18n.t("Удаляем курс..."),
              success: i18n.t("Курс удалён"),
              error: (error) => deleteCourseErrorMessage(error),
            });
            return mutationPromise;
          },
          onError: (error, id) => {
            if (!axios.isAxiosError(error)) return;
            const status = error.response?.status;
            const data = error.response?.data as
              | { students_count?: number }
              | undefined;

            if (status === 409) {
              const studentsCount =
                typeof data?.students_count === "number" && data.students_count > 0
                  ? data.students_count
                  : 1;
              patchCourseQueries(queryClient, id, { count_stud: studentsCount });
              return;
            }

            if (status === 403) {
              patchCourseQueries(queryClient, id, { can_delete: false });
              return;
            }

            if (status === 404) {
              queryClient.invalidateQueries({ queryKey: ['course'] });
              goToCourseList();
            }
          },
          onSuccess: (_data, id) => {
            queryClient.setQueryData(['course'], (old: CourseListItem[] | undefined) =>
              dropCourseFromList(old, id)
            );
            queryClient.setQueryData(
              ['course', 'archive'],
              (old: CourseListItem[] | undefined) => dropCourseFromList(old, id)
            );
            queryClient.removeQueries({
              queryKey: ['course', 'course-all-themes', id],
            });
            queryClient.removeQueries({ queryKey: ['course', 'modules', id] });
            queryClient.invalidateQueries({ queryKey: ['course'] });
            queryClient.invalidateQueries({ queryKey: ['statistics'], exact: false });
            goToCourseList();
          },
        });
      };


      export const useFinishCourse = () => {
        const queryClient = useQueryClient();
        return useMutation({
          mutationFn: (data: FinishCourseFormPayload) => {
            const mutationPromise = finishCourse({
              course_id:data.course_id,
              status:data.status,
              user_id:data.user_id
            });
            setExtraPoints({
              course:data.course_id,
              points:data.points,
              reason:data.reason,
              user_id:data.user_id
            })
            toast.promise(mutationPromise, {
              loading: i18n.t("Выставляем итоговый балл для студента..."),
              success: i18n.t("Итоговый балл выставлен!"),
              // error: "Ошибка при выставлении итога. Попробуйте снова.",
            });
            return mutationPromise;
          },
          onError: (error) => {
        toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));

            console.log(error.message);
          },
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['course'] });
            queryClient.invalidateQueries({ queryKey: ['table-perfomance'],exact:false });
          },
        });
      };
     

      export const useAddComment = () => {
        const queryClient = useQueryClient();
        return useMutation({
          mutationFn: ({ theme, text }: { theme: string; text: string }) => {
            const mutationPromise = createComment(theme,text);
            toast.promise(mutationPromise, {
              loading: i18n.t("Отправляем ваш комментарий..."),
              success: i18n.t("Отправка комментария прошла успешно!"),
              // error: "Ошибка при отправке комментария. Попробуйте снова.",
            });
            return mutationPromise;
          },
          onError: (error) => {
        toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));

            console.log(error.message);
          },
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['discussion'],exact:false  });
          },
        });
      };


      export const useReplyToComment = () => {
        const queryClient = useQueryClient();
        return useMutation({
          mutationFn: ({ comment_id, text }: { comment_id: string; text: string }) => {
            const mutationPromise = replyOnComment(comment_id,text);
            toast.promise(mutationPromise, {
              loading: i18n.t("Отвечаем на комментарий..."),
              success: i18n.t("Отправка комментария прошла успешно!"),
              // error: "Ошибка при отправке комментария. Попробуйте снова.",
            });
            return mutationPromise;
          },
          onError: (error) => {
        toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));

            console.log(error.message);
          },
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['discussion'],exact:false  });
          },
        });
      };

      
      export const useRateComment = () => {
        const queryClient = useQueryClient();
        return useMutation({
          mutationFn: ({ comment_id }: { comment_id: string }) => {
            const mutationPromise = likeComment(comment_id);
            return mutationPromise;
          },
          onError: (error) => {
        toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));

            console.log(error.message);
          },
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['discussion'],exact:false  });
          },
        });
      };

export const useDeleteAnswer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => {
      const mutationPromise = deleteAnswer(id);
      toast.promise(mutationPromise, {
        loading: i18n.t("Удаляем файл..."),
        success: i18n.t("Файл успешно удалён!"),
        error: (error) => apiErrorDetail(error, i18n.t("Не удалось удалить файл")),
      });
      return mutationPromise;
    },
    onError: (error) => {
      console.log(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-answer-task'], exact: false });
      queryClient.invalidateQueries({ queryKey: ['answer-task'], exact: false });
      queryClient.invalidateQueries({ queryKey: MY_SUBMISSIONS_QUERY_KEY, exact: false });
    },
  });
};

export const delete_material = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id:string) => {
      const mutationPromise = deleteMaterial(id);
      toast.promise(mutationPromise, {
        loading: i18n.t("Удаляем материал..."),
        success: i18n.t("Материал успешно удален!"),
        // error: "Ошибка при удалении из избранного. Попробуйте снова.",
      });
      return mutationPromise;
    },
    onError: (error) => {
      toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Что-то пошло не так") }));

    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course','task-materials'], exact: false });
      queryClient.invalidateQueries({ queryKey: COURSE_MATERIALS_QUERY_KEY, exact: false });
      queryClient.invalidateQueries({ queryKey: COURSE_FEED_QUERY_KEY, exact: false });
 
    },
  });
};

export const useBindCourseStreams = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: BindCourseStreamsPayload) => {
      const mutationPromise = bindCourseStreams(data);
      toast.promise(mutationPromise, {
        loading: i18n.t("Привязываем потоки к курсу..."),
        success: i18n.t("Потоки успешно привязаны к курсу!"),
      });
      return mutationPromise;
    },
    onError: (error) => {
      toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Не удалось привязать потоки") }));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course', 'streams'], exact: false });
    },
  });
};

export const useRemoveStudentFromCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      studentId,
    }: {
      courseId: string;
      studentId: number;
    }) => {
      const mutationPromise = removeStudentFromCourse(courseId, studentId);
      toast.promise(mutationPromise, {
        loading: i18n.t("Удаляем студента с курса..."),
        success: i18n.t("Студент удалён с курса"),
      });
      return mutationPromise;
    },
    onError: (error) => {
      toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Не удалось удалить студента") }));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["answer-task"], exact: false });
      queryClient.invalidateQueries({
        queryKey: ["table-perfomance"],
        exact: false,
      });
      queryClient.invalidateQueries({
        queryKey: COURSE_STUDENT_GROUPS_QUERY_KEY,
        exact: false,
      });
    },
  });
};

export const useDeleteCourseStream = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => {
      const mutationPromise = deleteCourseStream(id);
      toast.promise(mutationPromise, {
        loading: i18n.t("Отвязываем поток от курса..."),
        success: i18n.t("Поток успешно отвязан от курса!"),
      });
      return mutationPromise;
    },
    onError: (error) => {
      toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Не удалось отвязать поток") }));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course', 'streams'], exact: false });
    },
  });
};

export const useCreateCourseInvite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCourseInvitePayload) => {
      const mutationPromise = createCourseInviteLink(data);
      toast.promise(mutationPromise, {
        loading: i18n.t("Создаём приглашение..."),
        success: i18n.t("Приглашение на курс создано"),
      });
      return mutationPromise;
    },
    onError: (error) => {
      toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Не удалось создать приглашение") }));
    },
    onSuccess: (data, variables) => {
      if (data) {
        queryClient.setQueryData(['course', 'invite-link', variables.course_id], data);
      } else {
        queryClient.invalidateQueries({
          queryKey: ['course', 'invite-link', variables.course_id],
        });
      }
    },
  });
};

export const useDeleteCourseInvite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) => {
      const mutationPromise = deleteCourseInviteLink(courseId);
      toast.promise(mutationPromise, {
        loading: i18n.t("Удаляем приглашение..."),
        success: i18n.t("Приглашение удалено"),
      });
      return mutationPromise;
    },
    onError: (error) => {
      toast.error(i18n.t("Ошибка: {{message}}", { message: error?.message || i18n.t("Не удалось удалить приглашение") }));
    },
    onSuccess: (_data, courseId) => {
      queryClient.setQueryData(['course', 'invite-link', courseId], null);
    },
  });
};

export const useCreateAnnouncement = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      ...payload
    }: CreateAnnouncementPayload & { courseId: string }) => {
      const mutationPromise = createCourseAnnouncement(courseId, payload);
      toast.promise(mutationPromise, {
        loading: i18n.t("Публикуем объявление..."),
        success: i18n.t("Объявление опубликовано"),
      });
      return mutationPromise;
    },
    onError: (error) => {
      toast.error(i18n.t("Ошибка: {{message}}", { message: apiErrorDetail(error, i18n.t("Не удалось опубликовать объявление")) }));
    },
    onSuccess: (_data, { courseId }) => {
      queryClient.invalidateQueries({
        queryKey: [...COURSE_ANNOUNCEMENTS_QUERY_KEY, courseId],
      });
      queryClient.invalidateQueries({
        queryKey: [...COURSE_FEED_QUERY_KEY, courseId],
      });
    },
  });
};

export const useUpdateAnnouncement = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      announcementId,
      ...payload
    }: UpdateAnnouncementPayload & { courseId: string; announcementId: string }) => {
      const mutationPromise = updateCourseAnnouncement(
        courseId,
        announcementId,
        payload
      );
      toast.promise(mutationPromise, {
        loading: i18n.t("Сохраняем объявление..."),
        success: i18n.t("Объявление обновлено"),
      });
      return mutationPromise;
    },
    onError: (error) => {
      toast.error(i18n.t("Ошибка: {{message}}", { message: apiErrorDetail(error, i18n.t("Не удалось обновить объявление")) }));
    },
    onSuccess: (_data, { courseId }) => {
      queryClient.invalidateQueries({
        queryKey: [...COURSE_ANNOUNCEMENTS_QUERY_KEY, courseId],
      });
      queryClient.invalidateQueries({
        queryKey: [...COURSE_FEED_QUERY_KEY, courseId],
      });
    },
  });
};

export const useDeleteAnnouncement = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      announcementId,
    }: {
      courseId: string;
      announcementId: string;
    }) => {
      const mutationPromise = deleteCourseAnnouncement(courseId, announcementId);
      toast.promise(mutationPromise, {
        loading: i18n.t("Удаляем объявление..."),
        success: i18n.t("Объявление удалено"),
      });
      return mutationPromise;
    },
    onError: (error) => {
      toast.error(i18n.t("Ошибка: {{message}}", { message: apiErrorDetail(error, i18n.t("Не удалось удалить объявление")) }));
    },
    onSuccess: (_data, { courseId }) => {
      queryClient.invalidateQueries({
        queryKey: [...COURSE_ANNOUNCEMENTS_QUERY_KEY, courseId],
      });
      queryClient.invalidateQueries({
        queryKey: [...COURSE_FEED_QUERY_KEY, courseId],
      });
    },
  });
};

const invalidateCourseStudentGroups = (
  queryClient: QueryClient,
  courseId: string
) => {
  queryClient.invalidateQueries({
    queryKey: [...COURSE_STUDENT_GROUPS_QUERY_KEY, courseId],
  });
  queryClient.invalidateQueries({ queryKey: ["answer-task"], exact: false });
  queryClient.invalidateQueries({
    queryKey: ["table-perfomance"],
    exact: false,
  });
  queryClient.invalidateQueries({ queryKey: ["test", "result"], exact: false });
};

export const useCreateCourseStudentGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      data,
    }: {
      courseId: string;
      data: CreateCourseStudentGroupPayload;
    }) => {
      const mutationPromise = createCourseStudentGroup(courseId, data);
      toast.promise(mutationPromise, {
        loading: i18n.t("Создаем группу..."),
        success: i18n.t("Группа создана"),
        error: (error) => apiErrorDetail(error, i18n.t("Не удалось создать группу")),
      });
      return mutationPromise;
    },
    onSuccess: (_data, { courseId }) => {
      invalidateCourseStudentGroups(queryClient, courseId);
    },
  });
};

export const useEditCourseStudentGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      groupId,
      data,
    }: {
      courseId: string;
      groupId: string;
      data: EditCourseStudentGroupPayload;
    }) => {
      const mutationPromise = editCourseStudentGroup(courseId, groupId, data);
      toast.promise(mutationPromise, {
        loading: i18n.t("Обновляем группу..."),
        success: i18n.t("Группа обновлена"),
        error: (error) => apiErrorDetail(error, i18n.t("Не удалось обновить группу")),
      });
      return mutationPromise;
    },
    onSuccess: (_data, { courseId }) => {
      invalidateCourseStudentGroups(queryClient, courseId);
    },
  });
};

export const useDeleteCourseStudentGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      groupId,
    }: {
      courseId: string;
      groupId: string;
    }) => {
      const mutationPromise = deleteCourseStudentGroup(courseId, groupId);
      toast.promise(mutationPromise, {
        loading: i18n.t("Удаляем группу..."),
        success: i18n.t("Группа удалена"),
        error: (error) => apiErrorDetail(error, i18n.t("Не удалось удалить группу")),
      });
      return mutationPromise;
    },
    onSuccess: (_data, { courseId }) => {
      invalidateCourseStudentGroups(queryClient, courseId);
    },
  });
};