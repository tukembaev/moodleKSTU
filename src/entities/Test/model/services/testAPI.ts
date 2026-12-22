import axios from "axios";
import $api_edu from "shared/api/api_edu";
import {
  getTestMinPoints,
  normalizeListedTest,
  Test,
  TestCourse,
  TestDetails,
  TestResult,
  TestSubmissionPayload,
  TestSubmissionResponse,
} from "../types/test";
import { TestPayload } from "features/Test/model/types/test_payload";

export const getTestCourses = async (): Promise<TestCourse[]> => {
  const response = await $api_edu.get(`testing/courses/`);
  return response.data;
};

export const getAllTest = async (courseId?: string): Promise<Test[]> => {
  const response = await $api_edu.get(`testing/`, {
    params: courseId ? { course_id: courseId } : undefined,
  });
  return (response.data as Test[]).map(normalizeListedTest);
};

export const getTestQuestions = async (id: string | null): Promise<TestDetails> => {
  const response = await $api_edu.get(`testing/${id}/`);
  const data = response.data as TestDetails & {
    questions_per_attempt?: number;
    attempt_question_ids?: string[];
  };
  return {
    ...data,
    minPoints: getTestMinPoints(data),
    questionsPerAttempt: data.questionsPerAttempt ?? data.questions_per_attempt,
    attemptQuestionIds: data.attemptQuestionIds ?? data.attempt_question_ids,
  };
};

export const getTestResults = async (testId: string | null, courseId: string | null): Promise<TestResult[]> => {
  if (!testId || !courseId) {
    throw new Error("testId and courseId are required");
  }
  const response = await $api_edu.get(`results/${testId}/${courseId}/`);
  return response.data;
};

export const createTest = async (data: TestPayload) => {
  const response = await $api_edu.post(`testing/`, data);
  return response.data;
};

export const createTestWithFormData = async (formData: FormData): Promise<TestDetails> => {
  const response = await $api_edu.post(`testing/`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const updateTest = async (id: string, data: unknown): Promise<TestDetails> => {
  const response = await $api_edu.put(`testing/${id}/`, data);
  return response.data;
};

export const updateTestWithFormData = async (id: string, formData: FormData): Promise<TestDetails> => {
  const response = await $api_edu.put(`testing/${id}/`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const isNetworkSubmitError = (error: unknown) =>
  axios.isAxiosError(error) && !error.response;

export const submitTestAnswers = async (
  testId: string,
  data: TestSubmissionPayload
): Promise<TestSubmissionResponse> => {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await $api_edu.post(`tests/${testId}/submit/`, data);
      return response.data;
    } catch (error) {
      lastError = error;
      if (!isNetworkSubmitError(error) || attempt === 2) {
        throw error;
      }
      await wait(400 * (attempt + 1));
    }
  }
  throw lastError;
};

export interface AttachTestToCoursePayload {
  test_id: string;
  course_id: string;
}

export interface AttachTestToCourseResponse {
  message: string;
  course_id: string;
  test_id: string;
  is_open: boolean;
}

export const attachTestToCourse = async (
  data: AttachTestToCoursePayload
): Promise<AttachTestToCourseResponse> => {
  const response = await $api_edu.post(`tests/attach-to-course/`, data);
  return response.data;
};

export interface AttachTestsToCoursePayload {
  course_id: string;
  test_ids: string[];
}

export const attachTestsToCourse = async (
  data: AttachTestsToCoursePayload
): Promise<AttachTestToCourseResponse & { test_ids?: string[] }> => {
  const response = await $api_edu.post(`tests/attach-to-course/`, data);
  return response.data;
};

export interface SetTestAvailabilityPayload {
  test_id: string;
  course_id: string;
  is_open: boolean;
}

export interface SetTestAvailabilityResponse {
  test_id: string;
  course_id: string;
  is_open: boolean;
}

export const setTestAvailability = async (
  data: SetTestAvailabilityPayload
): Promise<SetTestAvailabilityResponse> => {
  const response = await $api_edu.patch(`tests/${data.test_id}/availability/`, {
    course_id: data.course_id,
    is_open: data.is_open,
  });
  return response.data;
};

export const deleteTest = async (testId: string): Promise<void> => {
  await $api_edu.delete(`testing/${testId}/`);
};

export interface ResetTestResultPayload {
  test_id: string;
  student_id: number;
  course_id: string;
}

export interface ResetTestResultResponse {
  message: string;
  test_id: string;
  student_id: number;
  course_id: string;
}

export interface AllowTestRetakeResponse {
  message: string;
  test_id: string;
  student_id: number;
  course_id: string;
  retakeAllowed: boolean;
}

export const allowTestRetake = async (
  data: ResetTestResultPayload
): Promise<AllowTestRetakeResponse> => {
  const response = await $api_edu.post(`tests/${data.test_id}/allow-retake/`, {
    student_id: data.student_id,
    course_id: data.course_id,
  });
  return response.data;
};

export const cancelTestRetake = async (
  data: ResetTestResultPayload
): Promise<AllowTestRetakeResponse> => {
  const response = await $api_edu.delete(`tests/${data.test_id}/allow-retake/`, {
    data: {
      student_id: data.student_id,
      course_id: data.course_id,
    },
  });
  return response.data;
};

export const resetTestResult = async (
  data: ResetTestResultPayload
): Promise<ResetTestResultResponse> => {
  const response = await $api_edu.post(`tests/${data.test_id}/reset-result/`, {
    student_id: data.student_id,
    course_id: data.course_id,
  });
  return response.data;
};
