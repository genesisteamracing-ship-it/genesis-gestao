import { z } from "zod";

export const wheelReadingSchema = z.object({
  timeSeconds: z
    .number({ invalid_type_error: "Informe um tempo válido em segundos." })
    .finite("Tempo inválido.")
    .min(0, "O tempo deve ser maior ou igual a 0 segundos."),
  rpm: z
    .number({ invalid_type_error: "Informe um valor válido de RPM." })
    .finite("RPM inválido.")
    .min(0, "O RPM deve ser maior ou igual a 0."),
});

const readingsListSchema = z
  .array(wheelReadingSchema)
  .min(2, "Informe pelo menos 2 leituras do tacômetro (Tempo × RPM).")
  .max(500, "O limite máximo é de 500 leituras por roda.")
  .superRefine((readings, ctx) => {
    const seenTimes = new Set<number>();
    let hasDuplicateTime = false;

    for (const point of readings) {
      const normalizedTime = Number(point.timeSeconds.toFixed(4));
      if (seenTimes.has(normalizedTime)) {
        hasDuplicateTime = true;
      }
      seenTimes.add(normalizedTime);
    }

    if (hasDuplicateTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Não informe dois pontos com exatamente o mesmo instante de tempo.",
      });
    }

    if (seenTimes.size < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "As leituras precisam conter pelo menos dois tempos distintos.",
      });
    }
  });

export const createEngineeringWheelSchema = z.object({
  name: z
    .string({ required_error: "Informe o nome ou versão da roda." })
    .trim()
    .min(2, "O nome da roda deve ter pelo menos 2 caracteres.")
    .max(100, "O nome da roda deve ter no máximo 100 caracteres."),
  weightGrams: z
    .number({ invalid_type_error: "Informe o peso da roda em gramas." })
    .finite("Peso inválido.")
    .positive("O peso deve ser maior que zero.")
    .max(10000, "O peso máximo permitido é 10.000 g."),
  diameterMm: z
    .number({ invalid_type_error: "Informe o diâmetro da roda em milímetros." })
    .finite("Diâmetro inválido.")
    .positive("O diâmetro deve ser maior que zero.")
    .max(1000, "O diâmetro máximo permitido é 1.000 mm."),
  momentOfInertiaGmm2: z
    .number({
      invalid_type_error:
        "Informe um momento de inércia válido em g·mm².",
    })
    .finite("Momento de inércia inválido.")
    .positive("O momento de inércia deve ser maior que zero.")
    .max(
      10_000_000,
      "O momento de inércia máximo permitido é 10.000.000 g·mm²."
    )
    .nullable()
    .optional()
    .transform((val) => (val === undefined ? null : val)),
  notes: z
    .string()
    .trim()
    .max(500, "As observações devem ter no máximo 500 caracteres.")
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  imageUrl: z
    .string({ required_error: "Envie uma foto válida da roda." })
    .trim()
    .url("A URL da foto da roda é inválida."),
  imagePath: z
    .string({ required_error: "Referência da foto obrigatória." })
    .trim()
    .min(3, "Referência da foto inválida."),
  readings: readingsListSchema,
});

export const updateEngineeringWheelSchema = createEngineeringWheelSchema;

export type CreateEngineeringWheelInput = z.infer<
  typeof createEngineeringWheelSchema
>;
export type UpdateEngineeringWheelInput = z.infer<
  typeof updateEngineeringWheelSchema
>;
