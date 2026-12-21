/// <reference types="astro/client" />
/// <reference types="astro/astro-jsx" />

import 'react';

declare global {
  namespace App {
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
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicAttributes extends astroHTML.JSX.AstroComponentDirectives {}
  }
}
