import { z } from 'zod';

// One target file per app (`specs/<name>.target.ts`): the single record of the
// Stage 0 Intake answers (docs/INTENT.md §13). Every object is strict, so a stray
// key such as `password` is rejected instead of silently kept.

const text = z.string().min(1);
const envName = z
  .string()
  .regex(/^[A-Z][A-Z0-9_]*$/, 'must name an environment variable (UPPER_SNAKE), never a value');
const baseUrl = z
  .string()
  .url()
  .refine((value) => /^https?:\/\//.test(value), 'must be an http(s) URL')
  .refine((value) => !/\/\/[^/]*@/.test(value), 'must not embed credentials');
const urlPath = z.string().startsWith('/');

const uiSchema = z
  .object({
    baseUrl,
    testIdAttribute: text.optional(),
    keyPages: z.array(z.object({ path: urlPath, requiresLogin: z.boolean() }).strict()).min(1),
  })
  .strict();

const apiSchema = z.object({ baseUrl, healthPath: urlPath.optional() }).strict();

const databaseSchema = z.discriminatedUnion('access', [
  z.object({ access: z.literal(false) }).strict(),
  z.object({ access: z.literal(true), how: text }).strict(),
]);

const authSchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal('none') }).strict(),
  z
    .object({
      method: z.literal('form'),
      loginPath: urlPath,
      usernameEnv: envName,
      passwordEnv: envName,
    })
    .strict(),
  z.object({ method: z.literal('apiKey'), header: text, keyEnv: envName }).strict(),
]);

export const TargetSchema = z
  .object({
    name: z.string().regex(/^[a-z0-9-]+$/),
    aliases: z.array(text).min(1),
    summary: text,
    ui: uiSchema.optional(),
    api: apiSchema.optional(),
    database: databaseSchema,
    auth: authSchema,
    constraints: z.array(text),
    scope: z.object({ included: z.array(text).min(1), excluded: z.array(text).min(1) }).strict(),
    originConfirmedOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    unknowns: z.array(text),
  })
  .strict()
  .refine((target) => target.ui || target.api, 'declare at least one surface: ui or api');

export type Target = z.infer<typeof TargetSchema>;
export type Surface = 'ui' | 'api';

export function defineTarget(target: Target): Target {
  return target;
}
