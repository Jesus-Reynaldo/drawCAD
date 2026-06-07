"use server";

import { prisma } from "@infra/db/prisma";
import { revalidatePath } from "next/cache";

/** Recursive JSON-compatible types that satisfy Prisma's InputJsonValue. */
type JsonPrimitive = string | number | boolean | null;
type JsonObject = { [key: string]: JsonValue };
type JsonArray = JsonValue[];
type JsonValue = JsonPrimitive | JsonObject | JsonArray;

export type ProjectData = {
  name: string;
  description?: string;
  userId: string;
};

export type SaveProjectData = {
  projectId: string;
  entities: JsonObject;
  layers: JsonArray;
  versionDescription?: string;
};

export async function createProject(data: ProjectData) {
  const project = await prisma.project.create({
    data: {
      name: data.name,
      description: data.description ?? null,
      userId: data.userId,
      entities: {},
      layers: [],
    },
  });
  revalidatePath("/dashboard");
  return project;
}

export async function getProjects(userId: string) {
  return prisma.project.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      description: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getProject(projectId: string) {
  return prisma.project.findUnique({
    where: { id: projectId },
    include: {
      versions: {
        orderBy: { version: "desc" },
        take: 10,
        select: { id: true, version: true, description: true, createdAt: true },
      },
    },
  });
}

export async function saveProject(data: SaveProjectData) {
  const current = await prisma.project.findUnique({
    where: { id: data.projectId },
    include: {
      versions: { orderBy: { version: "desc" }, take: 1 },
    },
  });

  if (!current) throw new Error("Project not found");

  const nextVersion = (current.versions[0]?.version ?? 0) + 1;

  const [updatedProject] = await prisma.$transaction([
    prisma.project.update({
      where: { id: data.projectId },
      data: {
        entities: data.entities,
        layers: data.layers,
        updatedAt: new Date(),
      },
    }),
    prisma.projectVersion.create({
      data: {
        projectId: data.projectId,
        version: nextVersion,
        entities: data.entities,
        layers: data.layers,
        description: data.versionDescription ?? null,
      },
    }),
  ]);

  revalidatePath(`/editor/${data.projectId}`);
  return updatedProject;
}

export async function deleteProject(projectId: string) {
  await prisma.project.delete({ where: { id: projectId } });
  revalidatePath("/dashboard");
}

export async function getOrCreateDemoUser() {
  return prisma.user.upsert({
    where: { email: "demo@drawcad.app" },
    create: { email: "demo@drawcad.app", name: "Demo User" },
    update: {},
  });
}
