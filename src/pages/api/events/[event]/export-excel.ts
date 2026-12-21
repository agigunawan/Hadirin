import type { APIRoute } from 'astro';
import { handleSpjExportRequest } from '@/lib/export-columns';
import { generateSpjExcelBuffer } from '@/lib/export-excel';

export const GET: APIRoute = (context) =>
  handleSpjExportRequest(context, 'excel', generateSpjExcelBuffer);
