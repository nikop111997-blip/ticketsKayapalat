
import { NextResponse } from "next/server";
import {
  verifyAdminPassword,
  setAdminSession,
} from "@/lib/ticketing/admin-auth";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const body = await request.json();
    const password = body?.password;

    if (
      typeof password !== "string" ||
      password.length === 0 ||
      password.length > 1024
    ) {
      return NextResponse.json(
        { success: false, message: "Enter a valid password" },
        { status: 400 }
      );
    }

    if (!verifyAdminPassword(password)) {
      return NextResponse.json(
        { success: false, message: "Incorrect admin password" },
        { status: 401 }
      );
    }

    await setAdminSession();

    return NextResponse.json({
      success: true,
      message: "Login successful",
    });
  } catch (error) {
    console.error("Admin login error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to login" },
      { status: 500 }
    );
  }
}
