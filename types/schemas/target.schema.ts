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
// An environment name is also the name of its file in env-config/.
export const ENV_NAME = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const addresses = z.object({ ui: baseUrl.optional(), api: baseUrl.optional() }).strict();

const uiSchema = z
  .object({
    baseUrl,
    testIdAttribute: text.optional(),
    keyPages: z
      .array(
        z
          .object({
            path: urlPath,
            requiresLogin: z.boolean(),
            // For a page that renders while the server answers with another status.
            expectStatus: z
              .object({ status: z.number().int().min(100).max(599), reason: text })
              .strict()
              .optional(),
          })
          .strict()
      )
      .min(1),
  })
  .strict();

const apiSchema = z
  .object({
    baseUrl,
    healthPath: urlPath.optional(),
    // Where the contract tests written for this API live.
    contractTests: text.optional(),
  })
  .strict();

// A known defect the baseline reports without failing; it fails once the defect is gone.
const knownDefectSchema = z
  .object({
    check: z.literal('accessibility'),
    rule: text,
    // The affected elements, whichever axe bucket reports them; any other set fails.
    selectors: z.array(text).min(1),
    reason: text,
    recordedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .strict();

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
      // Accessible names of the form's controls, when they differ from the defaults.
      labels: z.object({ username: text, password: text, submit: text }).strict().optional(),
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
    // Addresses per ENV=<name>; the target file is their only home. Never secrets.
    environments: z
      .record(z.string().regex(ENV_NAME, 'must be an environment name'), addresses)
      .optional(),
    database: databaseSchema,
    auth: authSchema,
    constraints: z.array(text),
    scope: z.object({ included: z.array(text).min(1), excluded: z.array(text).min(1) }).strict(),
    originConfirmedOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    knownDefects: z.array(knownDefectSchema).optional(),
    unknowns: z.array(text),
  })
  .strict()
  .refine((target) => target.ui || target.api, 'declare at least one surface: ui or api');

export type Target = z.infer<typeof TargetSchema>;
export type Surface = 'ui' | 'api';

export function defineTarget(target: Target): Target {
  return target;
}
