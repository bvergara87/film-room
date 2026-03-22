"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getProjects, saveProject, deleteProject } from "@/lib/projects";
import type { Project } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    setProjects(getProjects());
  }, []);

  function handleCreateProject() {
    const project: Project = {
      id: uuidv4(),
      name: `Project ${projects.length + 1}`,
      clips: [],
      createdAt: new Date().toISOString(),
    };
    saveProject(project);
    router.push(`/projects/${project.id}`);
  }

  function handleDelete(id: string) {
    deleteProject(id);
    setProjects(getProjects());
  }

  return (
    <div className="flex flex-col flex-1">
      <header className="border-b border-border px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Film Room</h1>
            <p className="text-sm text-muted-foreground">
              AI-powered football game film analysis
            </p>
          </div>
          <Button onClick={handleCreateProject}>New Project</Button>
        </div>
      </header>

      <main className="flex-1 px-6 py-8">
        <div className="mx-auto max-w-5xl">
          {projects.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 text-4xl">🏈</div>
                <CardTitle className="mb-2">No projects yet</CardTitle>
                <CardDescription className="mb-6 max-w-sm">
                  Create a project to start uploading game film clips and
                  running AI analysis on your plays.
                </CardDescription>
                <Button onClick={handleCreateProject}>
                  Create Your First Project
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <Card
                  key={project.id}
                  className="cursor-pointer transition-colors hover:bg-accent/50"
                  onClick={() => router.push(`/projects/${project.id}`)}
                >
                  <CardHeader>
                    <CardTitle className="text-base">
                      {project.name}
                    </CardTitle>
                    <CardDescription>
                      {project.clips.length} clip
                      {project.clips.length !== 1 ? "s" : ""}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Separator className="mb-3" />
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-muted-foreground">
                        {new Date(project.createdAt).toLocaleDateString()}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(project.id);
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
