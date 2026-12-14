// testing fetch function loading map data

import { fetchMapData } from "../lib/utils";

describe("fetchMapData", () => {
  it("returns a map", async () => {
    const mockMap = { layers: [], tilewidth: 16, tileheight: 16 };
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockMap),
    }) as jest.Mock;

    const map = await fetchMapData("/assets/maps/world.json");
    expect(map).toBeDefined();
    expect(map.layers).toEqual([]);
    expect(global.fetch).toHaveBeenCalledWith("/assets/maps/world.json");
  });
});
