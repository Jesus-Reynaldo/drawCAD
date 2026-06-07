import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@infra/db/prisma";

type Params = { params: Promise<{ id: string }> };

/* GET /api/projects/:id — load a single project (entities + layers) */
export async function GET(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
  });

  if (!project || project.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(project);
}

/* PUT /api/projects/:id — save entities + layers */
export async function PUT(req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    select: { userId: true },
  });

  if (!project || project.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));

  const updated = await prisma.project.update({
    where: { id },
    data: {
      entities:    body.entities    ?? {},
      layers:      body.layers      ?? [],
      name:        body.name        ? String(body.name) : undefined,
      description: body.description !== undefined ? String(body.description) : undefined,
    },
  });

  return NextResponse.json({ ok: true, updatedAt: updated.updatedAt });
}

/* DELETE /api/projects/:id */
export async function DELETE(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    select: { userId: true },
  });

  if (!project || project.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.project.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
