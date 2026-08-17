import { TFile } from "obsidian";
import { describe, expect, it, vi } from "vitest";
import { MyAdapter } from "../../src/gitManager/myAdapter";

function createAdapter(existingFile: boolean) {
    const writeBinary =
        vi.fn<(path: string, data: ArrayBuffer) => Promise<void>>();
    writeBinary.mockResolvedValue(undefined);
    const vault = {
        adapter: { writeBinary },
        getAbstractFileByPath: vi.fn(() => (existingFile ? new TFile() : null)),
        modifyBinary: vi.fn(),
        createBinary: vi.fn(),
    };
    const plugin = {
        settings: { basePath: "", gitDir: ".git" },
        gitManager: { getRelativeVaultPath: (path: string) => path },
    };

    return {
        adapter: new MyAdapter(vault as never, plugin as never),
        vault,
        writeBinary,
    };
}

describe("MyAdapter.writeFile", () => {
    it.each([
        ["existing", true],
        ["new", false],
    ])("uses DataAdapter.writeBinary for an %s file", async (_, existing) => {
        const { adapter, vault, writeBinary } = createAdapter(existing);
        const data = new Uint8Array([1, 2, 3]);

        await adapter.writeFile("notes/test.md", data);

        expect(writeBinary).toHaveBeenCalledWith("notes/test.md", data.buffer);
        expect(vault.modifyBinary).not.toHaveBeenCalled();
        expect(vault.createBinary).not.toHaveBeenCalled();
    });

    it("propagates DataAdapter write failures", async () => {
        const { adapter, writeBinary } = createAdapter(true);
        const error = new Error("adapter write failed");
        writeBinary.mockRejectedValueOnce(error);

        await expect(
            adapter.writeFile("notes/test.md", new Uint8Array([1]))
        ).rejects.toBe(error);
    });

    it("keeps index writes in memory", async () => {
        const { adapter, writeBinary } = createAdapter(false);
        const data = new Uint8Array([1, 2, 3]);

        await adapter.writeFile(".git/index", data);

        expect(adapter.index).toBe(data.buffer);
        expect(writeBinary).not.toHaveBeenCalled();
    });
});
