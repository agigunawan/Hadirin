/// <reference types="astro/client" />

declare namespace App {
  interface SessionUser {
    id: string;
    username: string;
    name: string;
    role: 'SUPER_ADMIN' | 'ADMIN_TIM_KERJA';
    workUnit: string | null;
  }

  interface Locals {
    user: SessionUser | null;
  }
}
