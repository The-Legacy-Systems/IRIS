import { getTasksClient } from "./client";

export async function createTask(userId: string, title?: string) {
  const tasks = await getTasksClient(userId);

  const safeTitle =
    typeof title === "string" && title.trim().length > 0
      ? title.trim()
      : "New Task";

  await tasks.tasks.insert({
    tasklist: "@default",
    requestBody: { title: safeTitle },
  });

  return {
    success: true,
    title: safeTitle,
  };
}



export async function listTasks(userId: string) {
  const tasksClient = await getTasksClient(userId);

  const res = await tasksClient.tasks.list({
    tasklist: "@default",
  });

  return {
    success: true,
    tasks: Array.isArray(res.data.items) ? res.data.items : [],
  };
}


export async function updateTask(userId: string, taskId: string, updates: { done?: boolean }) {
  const client = await getTasksClient(userId);

  // Convert boolean to Google Task status
  const body: any = {};
  if (updates.done !== undefined) {
    body.status = updates.done ? "completed" : "needsAction";
  }

  const res = await client.tasks.patch({
    tasklist: "@default",
    task: taskId,
    requestBody: body,
  });

  return res.data;
}


export async function deleteTask(userId: string, taskId: string) {
  const tasks = await getTasksClient(userId);

  await tasks.tasks.delete({
    tasklist: "@default",
    task: taskId,
  });

  return {
    success: true,
    message: "🗑️ Task deleted successfully.",
  };
}
