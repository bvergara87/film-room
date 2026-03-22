"use client";

import { useState, useEffect, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PlayDiagramView } from "@/components/play-diagram";
import { getProject, saveProject } from "@/lib/projects";
import type { Project, Clip, PlayAnalysis } from "@/lib/types";
import { v4 as uuidv4 } from "uuid";

export default function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [selectedClip, setSelectedClip] = useState<Clip | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [projectName, setProjectName] = useState("");

  const loadProject = useCallback(() => {
    const p = getProject(id);
    if (p) {
      setProject(p);
      setProjectName(p.name);
      if (!selectedClip && p.clips.length > 0) {
        setSelectedClip(p.clips[0]);
      }
    }
  }, [id, selectedClip]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  function handleNameSave() {
    if (!project) return;
    const updated = { ...project, name: projectName };
    saveProject(updated);
    setProject(updated);
    setEditingName(false);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !project) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const { url } = await res.json();

      const clip: Clip = {
        id: uuidv4(),
        name: file.name,
        url,
        createdAt: new Date().toISOString(),
      };

      const updated = { ...project, clips: [...project.clips, clip] };
      saveProject(updated);
      setProject(updated);
      setSelectedClip(clip);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleAnalyze(clip: Clip) {
    if (!project) return;
    setAnalyzing(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl: clip.url }),
      });
      const { analysis }: { analysis: PlayAnalysis } = await res.json();

      const updatedClip = { ...clip, analysis };
      const updatedClips = project.clips.map((c) =>
        c.id === clip.id ? updatedClip : c
      );
      const updated = { ...project, clips: updatedClips };
      saveProject(updated);
      setProject(updated);
      setSelectedClip(updatedClip);
    } finally {
      setAnalyzing(false);
    }
  }

  function handleDeleteClip(clipId: string) {
    if (!project) return;
    const updatedClips = project.clips.filter((c) => c.id !== clipId);
    const updated = { ...project, clips: updatedClips };
    saveProject(updated);
    setProject(updated);
    if (selectedClip?.id === clipId) {
      setSelectedClip(updatedClips[0] || null);
    }
  }

  if (!project) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Skeleton className="h-64 w-96" />
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1">
      {/* Header */}
      <header className="border-b border-border px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/")}
            >
              &larr; Projects
            </Button>
            <Separator orientation="vertical" className="h-6" />
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  className="rounded border border-input bg-transparent px-2 py-1 text-lg font-semibold outline-none focus:ring-1 focus:ring-ring"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleNameSave()}
                  autoFocus
                />
                <Button size="sm" onClick={handleNameSave}>
                  Save
                </Button>
              </div>
            ) : (
              <h1
                className="cursor-pointer text-lg font-semibold hover:text-muted-foreground"
                onClick={() => setEditingName(true)}
              >
                {project.name}
              </h1>
            )}
            <Badge variant="secondary">
              {project.clips.length} clip{project.clips.length !== 1 ? "s" : ""}
            </Badge>
          </div>
          <div>
            <Button
              disabled={uploading}
              onClick={() =>
                document.getElementById("upload-input")?.click()
              }
            >
              {uploading ? "Uploading..." : "Upload Clip"}
            </Button>
            <input
              id="upload-input"
              type="file"
              accept="video/*"
              className="hidden"
              onChange={handleUpload}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Clip sidebar */}
        <aside className="w-64 shrink-0 border-r border-border">
          <ScrollArea className="h-full">
            <div className="p-4">
              <h2 className="mb-3 text-sm font-medium text-muted-foreground">
                Clips
              </h2>
              {project.clips.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Upload a clip to get started.
                </p>
              ) : (
                <div className="flex flex-col gap-1">
                  {project.clips.map((clip) => (
                    <button
                      key={clip.id}
                      className={`group flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors ${
                        selectedClip?.id === clip.id
                          ? "bg-accent text-accent-foreground"
                          : "hover:bg-accent/50"
                      }`}
                      onClick={() => setSelectedClip(clip)}
                    >
                      <span className="truncate">{clip.name}</span>
                      <span className="flex shrink-0 items-center gap-1">
                        {clip.analysis && (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1"
                          >
                            Analyzed
                          </Badge>
                        )}
                        <button
                          className="hidden text-destructive group-hover:inline"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteClip(clip.id);
                          }}
                        >
                          &times;
                        </button>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>
        </aside>

        {/* Main panel */}
        <main className="flex-1 overflow-auto p-6">
          <div className="mx-auto max-w-4xl">
            {!selectedClip ? (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="mb-4 text-4xl">🎬</div>
                  <CardTitle className="mb-2">No clip selected</CardTitle>
                  <CardDescription>
                    Upload a game film clip to begin analysis.
                  </CardDescription>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-6">
                {/* Video player */}
                <Card>
                  <CardContent className="p-0">
                    <video
                      src={selectedClip.url}
                      controls
                      className="w-full rounded-t-lg"
                    />
                    <div className="flex items-center justify-between p-4">
                      <div>
                        <h3 className="font-medium">{selectedClip.name}</h3>
                        <p className="font-mono text-xs text-muted-foreground">
                          {new Date(selectedClip.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <Button
                        onClick={() => handleAnalyze(selectedClip)}
                        disabled={analyzing}
                      >
                        {analyzing
                          ? "Analyzing..."
                          : selectedClip.analysis
                            ? "Re-analyze"
                            : "Analyze Play"}
                      </Button>
                    </div>
                    {analyzing && (
                      <div className="px-4 pb-4">
                        <Progress value={null} className="h-1" />
                        <p className="mt-2 text-center text-sm text-muted-foreground">
                          AI is reviewing the film...
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Analysis results */}
                {selectedClip.analysis && (
                  <Tabs defaultValue="breakdown">
                    <TabsList>
                      <TabsTrigger value="breakdown">
                        Play Breakdown
                      </TabsTrigger>
                      <TabsTrigger value="diagram">Play Diagram</TabsTrigger>
                      <TabsTrigger value="players">Key Players</TabsTrigger>
                    </TabsList>

                    <TabsContent value="breakdown" className="mt-4">
                      <Card>
                        <CardHeader>
                          <div className="flex items-center gap-2">
                            <Badge>{selectedClip.analysis.playType}</Badge>
                            <Badge variant="outline">
                              {selectedClip.analysis.result}
                            </Badge>
                            {selectedClip.analysis.yardage !== null &&
                              selectedClip.analysis.yardage !== undefined && (
                                <Badge variant="secondary">
                                  {selectedClip.analysis.yardage > 0 ? "+" : ""}
                                  {selectedClip.analysis.yardage} yards
                                </Badge>
                              )}
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <h4 className="mb-1 text-sm font-medium text-muted-foreground">
                              Summary
                            </h4>
                            <p className="text-sm leading-relaxed">
                              {selectedClip.analysis.summary}
                            </p>
                          </div>
                          <Separator />
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <h4 className="mb-1 text-sm font-medium text-muted-foreground">
                                Offensive Formation
                              </h4>
                              <p className="text-sm font-medium">
                                {selectedClip.analysis.formation.offense}
                              </p>
                            </div>
                            <div>
                              <h4 className="mb-1 text-sm font-medium text-muted-foreground">
                                Defensive Formation
                              </h4>
                              <p className="text-sm font-medium">
                                {selectedClip.analysis.formation.defense}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="diagram" className="mt-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">
                            Play Diagram
                          </CardTitle>
                          <CardDescription>
                            Pre-snap alignment with routes and assignments
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <PlayDiagramView
                            diagram={selectedClip.analysis.diagram}
                          />
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="players" className="mt-4">
                      <div className="grid gap-3">
                        {selectedClip.analysis.keyPlayers.map((player, i) => (
                          <Card key={i}>
                            <CardContent className="flex items-start gap-4 p-4">
                              <Badge
                                variant="outline"
                                className="mt-0.5 shrink-0 font-mono"
                              >
                                {player.position}
                              </Badge>
                              <div>
                                <p className="text-sm font-medium">
                                  {player.role}
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {player.description}
                                </p>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </TabsContent>
                  </Tabs>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
