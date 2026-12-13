import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_WARRANTY_BRANCHES,
  extractBranchesFromConditions,
  mergeWarrantyBranchOptions,
} from "@/lib/warranty";

export async function GET() {
  try {
    const conditions = await prisma.warrantyCondition.findMany({
      select: { branches: true },
      where: { branches: { not: null } },
    });

    const branchStats = extractBranchesFromConditions(conditions);
    const dbBranchNames = branchStats.map((item) => item.name);
    const branches = mergeWarrantyBranchOptions(dbBranchNames);

    return NextResponse.json({
      success: true,
      branches,
      dbBranchCount: dbBranchNames.length,
      branchStats,
      source: "database",
    });
  } catch (error) {
    console.error("Failed to fetch warranty branches:", error);
    return NextResponse.json(
      {
        success: true,
        branches: [...DEFAULT_WARRANTY_BRANCHES],
        dbBranchCount: 0,
        branchStats: [],
        source: "fallback",
      },
      { status: 200 },
    );
  }
}
