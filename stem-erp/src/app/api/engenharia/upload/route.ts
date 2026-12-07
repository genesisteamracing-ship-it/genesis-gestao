import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { getCurrentUserFromSession } from "@/services/auth-service";
import { resolveActiveTeam } from "@/services/financial-service";
import {
  isAllowedEngineeringImageMime,
  MAX_ENGINEERING_IMAGE_BYTES,
  uploadEngineeringImage,
  type EngineeringStorageCategory,
} from "@/lib/supabase-storage";

const ALLOWED_CATEGORIES: ReadonlySet<string> = new Set([
  "wheels",
  "bodies",
  "wings",
  "cars",
]);

export async function POST(request: Request) {
  try {
    const user = await getCurrentUserFromSession();
    if (!user) {
      return NextResponse.json(
        { error: "Sessão inválida ou expirada. Faça login novamente." },
        { status: 401 }
      );
    }

    if (user.role === UserRole.AUDITOR) {
      return NextResponse.json(
        { error: "Perfil Auditor possui acesso somente leitura." },
        { status: 403 }
      );
    }

    const { activeTeam } = await resolveActiveTeam(user);
    if (!activeTeam?.id) {
      return NextResponse.json(
        { error: "Nenhuma equipe ativa encontrada para o envio da imagem." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const rawFile = formData.get("file");
    const rawCategory = String(formData.get("category") ?? "wheels");
    const category: EngineeringStorageCategory = ALLOWED_CATEGORIES.has(
      rawCategory
    )
      ? (rawCategory as EngineeringStorageCategory)
      : "wheels";

    if (!(rawFile instanceof File)) {
      return NextResponse.json(
        { error: "Selecione uma imagem válida para enviar." },
        { status: 400 }
      );
    }

    if (!isAllowedEngineeringImageMime(rawFile.type)) {
      return NextResponse.json(
        { error: "Formato não suportado. Envie JPG, PNG ou WebP." },
        { status: 400 }
      );
    }

    if (rawFile.size <= 0 || rawFile.size > MAX_ENGINEERING_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "A imagem deve ter entre 1 byte e 10 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await rawFile.arrayBuffer();
    const uploaded = await uploadEngineeringImage({
      teamId: activeTeam.id,
      category,
      buffer: Buffer.from(arrayBuffer),
      mimeType: rawFile.type,
    });

    return NextResponse.json(uploaded, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível concluir o envio da imagem.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
