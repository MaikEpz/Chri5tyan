import { describe, expect, it, vi } from "vitest";
import { createMonitorExperiencePreloader } from "../../src/presentation/components/monitor/monitorExperiencePreload.js";

describe("precarga de las experiencias del monitor", () => {
  it("reutiliza una sola promesa y prepara cada módulo una vez", async () => {
    const loadDesktop = vi.fn().mockResolvedValue({});
    const loadPhone = vi.fn().mockResolvedValue({});
    const prepareImage = vi.fn().mockResolvedValue();
    const prepareVideo = vi.fn().mockResolvedValue();
    const preload = createMonitorExperiencePreloader({
      imageUrls: ["one.webp", "two.webp"],
      videoUrls: ["one.mp4"],
      loadModules: [loadDesktop, loadPhone],
      prepareImage,
      prepareVideo,
    });

    const first = preload();
    const second = preload();

    expect(second).toBe(first);
    await first;
    expect(loadDesktop).toHaveBeenCalledTimes(1);
    expect(loadPhone).toHaveBeenCalledTimes(1);
    expect(prepareImage).toHaveBeenCalledTimes(2);
    expect(prepareVideo).toHaveBeenCalledTimes(1);
    expect(prepareVideo).toHaveBeenCalledWith("one.mp4", { retain: true });
  });

  it("prepara los vídeos secuencialmente", async () => {
    const releases = [];
    let activeVideos = 0;
    let maximumActiveVideos = 0;
    const prepareVideo = vi.fn(() => new Promise((resolve) => {
      activeVideos += 1;
      maximumActiveVideos = Math.max(maximumActiveVideos, activeVideos);
      releases.push(() => {
        activeVideos -= 1;
        resolve();
      });
    }));
    const preload = createMonitorExperiencePreloader({
      videoUrls: ["first.mp4", "second.mp4", "third.mp4"],
      prepareVideo,
    });

    const pending = preload();
    await vi.waitFor(() => expect(releases).toHaveLength(1));
    releases.shift()();
    await vi.waitFor(() => expect(releases).toHaveLength(1));
    releases.shift()();
    await vi.waitFor(() => expect(releases).toHaveLength(1));
    releases.shift()();
    await pending;

    expect(maximumActiveVideos).toBe(1);
    expect(prepareVideo.mock.calls.map(([url]) => url)).toEqual([
      "first.mp4",
      "second.mp4",
      "third.mp4",
    ]);
    expect(prepareVideo.mock.calls.map(([, options]) => options)).toEqual([
      { retain: true },
      { retain: false },
      { retain: false },
    ]);
  });

  it("continúa ante fallos multimedia o al alcanzar el límite de espera", async () => {
    const failedMediaPreload = createMonitorExperiencePreloader({
      imageUrls: ["broken.webp"],
      videoUrls: ["broken.mp4"],
      prepareImage: () => Promise.reject(new Error("image")),
      prepareVideo: () => Promise.reject(new Error("video")),
    });

    await expect(failedMediaPreload()).resolves.toEqual({ timedOut: false });

    const timedPreload = createMonitorExperiencePreloader({
      loadModules: [() => new Promise(() => {})],
    });
    await expect(timedPreload({ timeoutMs: 5 })).resolves.toEqual({ timedOut: true });
  });
});
