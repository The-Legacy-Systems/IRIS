import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function getUserIdFromCookies(): Promise<string> {
  const cookieStore =await cookies();
  const userCookie = cookieStore.get("iris-user");

  if (!userCookie?.value) {
    throw new Error("User not authenticated");
  }

  let user;
  try {
    user = JSON.parse(userCookie.value);
  } catch {
    throw new Error("Invalid user cookie format");
  }

  if (!user?.id) {
    throw new Error("User ID missing in cookie");
  }

  return user.id;
}
