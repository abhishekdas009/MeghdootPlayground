import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  extractWarrantyImportHeaders,
  hasMatchingHeader,
  parseSubFamilyWarrantyImport,
  parseWarrantyImport,
} from '@/lib/warranty';

export async function POST(request: Request) {
  try {
    let csvData: string | null = null;
    let type = 'model';
    
    // Check Content-Type to support both JSON and FormData
    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = await request.json();
      csvData = body.csvData;
      if (body.type) type = body.type;
    } else {
      const formData = await request.formData();
      const csvFile = formData.get('csvFile') as File | null;
      const csvText = formData.get('csvText') as string | null;
      const typeStr = formData.get('type') as string | null;
      if (typeStr) type = typeStr;
      
      if (csvFile) {
        csvData = await csvFile.text();
      } else if (csvText) {
        csvData = csvText;
      }
    }

    if (!csvData) {
      return NextResponse.json({ error: 'No CSV data provided' }, { status: 400 });
    }

    const fields = extractWarrantyImportHeaders(csvData);
    if (
      hasMatchingHeader(
        fields,
        'Product_Sub_Family__c',
        'ProductSubFamily__c',
        'Product_Sub_Family',
        'ProductSubFamily',
      )
    ) {
      type = 'subfamily';
    }

    if (type === 'subfamily') {
      const subFamilyResult = parseSubFamilyWarrantyImport(csvData);
      if (subFamilyResult.errors.length > 0) {
        return NextResponse.json({ error: subFamilyResult.errors.join('\n') }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.productSubFamilyWarranty.deleteMany({}),
        prisma.productSubFamilyWarranty.createMany({ data: subFamilyResult.records })
      ]);

      return NextResponse.json({ success: true, count: subFamilyResult.records.length });
    }

    const parseResult = parseWarrantyImport(csvData);

    if (parseResult.errors.length > 0) {
      return NextResponse.json({ error: parseResult.errors.join('\n') }, { status: 400 });
    }

    if (parseResult.conditions.length === 0) {
      return NextResponse.json({ error: 'No valid rows found in CSV. Make sure you upload or paste in the standard format.' }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.warrantyCondition.deleteMany({}),
      prisma.warrantyCondition.createMany({
        data: parseResult.conditions.map(cond => ({
          sourceRow: cond.sourceRow,
          termName: cond.termName,
          duration: cond.duration,
          unitOfTime: cond.unitOfTime,
          installationDateOperator: cond.installationDateOperator,
          installationFrom: cond.installationFrom,
          installationTo: cond.installationTo,
          branchOperator: cond.branchOperator,
          branches: cond.branches,
          modelOperator: cond.modelOperator,
          models: cond.models
        }))
      })
    ], { maxWait: 20000, timeout: 60000 });

    return NextResponse.json({
      success: true,
      count: parseResult.conditions.length,
      ...(parseResult.warnings.length > 0 ? { warnings: parseResult.warnings } : {}),
    });

  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Error uploading warranty data:', error);
    return NextResponse.json(
      { error: `Upload failed: ${message}` },
      { status: 500 }
    );
  }
}
