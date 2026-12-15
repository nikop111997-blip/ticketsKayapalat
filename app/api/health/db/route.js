
import { NextResponse } from "next/server";
import { getDB } from "@/lib/ticketing/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const db = await getDB();
    await db.command({ ping: 1 });

    return NextResponse.json({
      success: true,
      message: "MongoDB connected successfully",
      database: db.databaseName,
    });
  } catch (error) {
    console.error("MongoDB connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "MongoDB connection failed",
      },
      { status: 500 }
    );
  }
}
