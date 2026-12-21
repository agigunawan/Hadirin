import type { APIRoute } from 'astro';
import { handleSpjExportRequest } from '@/lib/export-columns';
import { generateSpjPdfBuffer } from '@/lib/export-pdf';

export const GET: APIRoute = (context) =>
  handleSpjExportRequest(context, 'pdf', generateSpjPdfBuffer);
