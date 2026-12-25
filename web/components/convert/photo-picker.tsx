"use client";

import { useEffect, useRef, useState } from "react";
import { partAt } from "@/lib/parts";
import { applyCutout } from "@/lib/photo";
import { drawChoice, keepParts, keptLayer, openScene, playBreakup, type Scene, thumbnail } from "@/lib/scene";
import { Cutout } from "./cutout";

type Stage =
  | { step: "opening" }
  | { step: "choosing" }
  | { step: "removing"; preparing: boolean }
  | { step: "done"; result: Blob };

/** Lets people choose what to keep when the cutout shows several separate things, then removes the rest. */
export function PhotoPicker({ source, upload, cutout, name, again }: {
  source: File;
  upload: Blob;
  cutout: Blob;
  name: string;
  again: React.ReactNode;
}) {
  const [stage, setStage] = useState<Stage>({ step: "opening" });
  const [scene, setScene] = useState<Scene>();
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [kept, setKept] = useState<ReadonlySet<number>>(new Set());
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let current = true;
    openScene(upload, cutout)
      .then((opened) => {
        if (!current) return;
        const { list } = opened.parts;
        const several = list.length > 1;
        setThumbnails(several ? list.map((part) => thumbnail(opened, part.id)) : []);
        setKept(new Set(list.map((part) => part.id)));
        setScene(opened);
        setStage(several ? { step: "choosing" } : { step: "removing", preparing: false });
      })
      .catch(async () => {
        // The browser couldn't draw it, so skip the choosing and the effect.
        const result = await applyCutout(source, cutout).catch(() => cutout);
        if (current) setStage({ step: "done", result });
      });
    return () => {
      current = false;
    };
  }, [source, upload, cutout]);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (scene && context && stage.step === "choosing") drawChoice(context, scene, kept);
  }, [scene, stage.step, kept]);

  const removing = stage.step === "removing";
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!removing || !scene || !context) return;
    const controller = new AbortController();
    const { signal } = controller;
    (async () => {
      const everything = kept.size === scene.parts.list.length;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      await playBreakup(context, scene, everything ? scene.cutout : keptLayer(scene, kept), calm, signal);
      if (signal.aborted) return;
      // Full-size work comes after the effect, because it would make it stutter.
      setStage({ step: "removing", preparing: true });
      const outline = await keepParts(cutout, scene.parts, kept);
      const result = await applyCutout(source, outline).catch(() => outline);
      if (!signal.aborted) setStage({ step: "done", result });
    })().catch(() => !signal.aborted && setStage({ step: "done", result: cutout }));
    return () => controller.abort();
  }, [removing, scene, kept, source, cutout]);

  const toggle = (id: number) =>
    setKept((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  if (stage.step === "done")
    return (
      <Cutout
        source={source}
        result={stage.result}
        name={name}
        again={
          <>
            {scene && scene.parts.list.length > 1 && (
              <button type="button" className="btn-plain" onClick={() => setStage({ step: "choosing" })}>
                Change selection
              </button>
            )}
            {again}
          </>
        }
      />
    );

  const choosing = stage.step === "choosing";
  return (
    <div className="sheet p-5 pt-10 sm:p-8 sm:pt-10">
      <div role="status" className="mb-4">
        <p className="text-xl font-bold">
          {choosing ? `Found ${thumbnails.length} separate things` : removing && stage.preparing ? "Preparing the full-size picture…" : "Removing the background…"}
        </p>
        {choosing && <p className="mt-1 text-muted">Tap the ones you don&apos;t want. They&apos;ll go away with the background.</p>}
      </div>
      <div className="flex justify-center">
        {scene ? (
          <canvas
            ref={canvas}
            width={scene.width}
            height={scene.height}
            role="img"
            aria-label={choosing ? "Your photo. What you keep is bright, everything else is dimmed." : "The background breaking up"}
            onClick={(e) => {
              if (!choosing) return;
              const box = e.currentTarget.getBoundingClientRect();
              const id = partAt(scene.parts, (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
              if (id) toggle(id);
            }}
            className={`max-h-[65vh] max-w-full rounded-xl ${choosing ? "cursor-pointer" : "checkerboard"}`}
          />
        ) : (
          <div className="h-72 sm:h-96" />
        )}
      </div>
      {choosing && (
        <>
          <div role="group" aria-label="Things to keep" className="mt-5 flex flex-wrap gap-2">
            {thumbnails.map((picture, i) => {
              const on = kept.has(i + 1);
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={on}
                  aria-label={`Keep item ${i + 1}`}
                  onClick={() => toggle(i + 1)}
                  className="group flex cursor-pointer items-center gap-3 rounded-lg border-2 border-line bg-white py-2 pr-4 pl-2 text-left aria-pressed:border-brand"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={picture} alt="" className="checkerboard size-12 rounded group-aria-[pressed=false]:opacity-40" />
                  <span>
                    <span className="block font-semibold">Item {i + 1}</span>
                    <span className="block text-sm text-muted">{on ? "Keep" : "Remove"}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn-main text-lg"
              disabled={!kept.size}
              onClick={() => setStage({ step: "removing", preparing: false })}
            >
              Remove background
            </button>
            {again}
            {!kept.size && <p className="text-muted">Keep at least one thing.</p>}
          </div>
        </>
      )}
    </div>
  );
}
