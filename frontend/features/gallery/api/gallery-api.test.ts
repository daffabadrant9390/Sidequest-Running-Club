import { requestJson, requestNoContent } from "@/lib/api/request-json";

import { buildGalleryItem } from "../test-support/build-gallery-item";
import {
  createGalleryItem,
  deleteGalleryItem,
  listEveryGalleryItem,
  listGalleryItems,
  saveGalleryOrder,
  updateGalleryItem,
} from "./gallery-api";

jest.mock("@/lib/api/request-json");

const requestJsonMock = jest.mocked(requestJson);
const item = buildGalleryItem();

beforeEach(() => jest.resetAllMocks());

describe("gallery API", () => {
  it("lists every tag or only one", async () => {
    requestJsonMock.mockResolvedValue({ items: [] });

    await listGalleryItems({ tag: "", visibility: "all", page: 1 });
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: "/api/gallery-items?page=1&pageSize=24" }),
    );

    await listGalleryItems({ tag: "Long Run", visibility: "all", page: 2 });
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: "/api/gallery-items?page=2&pageSize=24&tag=Long+Run" }),
    );
  });

  it("creates and changes an item", async () => {
    requestJsonMock.mockResolvedValue({ item });

    await expect(createGalleryItem({ mediaId: "m", tag: "Shoot" })).resolves.toEqual(item);
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: "POST", body: { mediaId: "m", tag: "Shoot" } }),
    );

    await expect(updateGalleryItem(item.id, { published: false })).resolves.toEqual(item);
    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: "PATCH", body: { published: false } }),
    );
  });

  it("deletes an item", async () => {
    await deleteGalleryItem(item.id);
    expect(requestNoContent).toHaveBeenCalledWith({
      path: `/api/gallery-items/${item.id}`,
      method: "DELETE",
    });
  });

  it("can list only the items the website shows or hides", async () => {
    requestJsonMock.mockResolvedValue({ items: [] });

    await listGalleryItems({ tag: "", visibility: "hidden", page: 1 });

    expect(requestJsonMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        path: "/api/gallery-items?page=1&pageSize=24&visibility=hidden",
      }),
    );
  });

  it("reads every page when listing everything for the arrange screen", async () => {
    const pageItem = (id: string) => buildGalleryItem({ id });
    requestJsonMock
      .mockResolvedValueOnce({
        items: [pageItem("a0000000-0000-4000-8000-000000000001")],
        totalCount: 101,
      })
      .mockResolvedValueOnce({
        items: [pageItem("a0000000-0000-4000-8000-000000000002")],
        totalCount: 101,
      });

    const everyItem = await listEveryGalleryItem();

    expect(everyItem).toHaveLength(2);
    expect(requestJsonMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ path: "/api/gallery-items?page=2&pageSize=100" }),
    );
  });

  it("stops listing when the gallery is empty", async () => {
    requestJsonMock.mockResolvedValue({ items: [], totalCount: 0 });

    await expect(listEveryGalleryItem()).resolves.toEqual([]);
    expect(requestJsonMock).toHaveBeenCalledTimes(1);
  });

  it("saves the order as one list of ids", async () => {
    await saveGalleryOrder(["x", "y"]);

    expect(requestNoContent).toHaveBeenCalledWith({
      path: "/api/gallery-items/order",
      method: "PUT",
      body: { itemIds: ["x", "y"] },
    });
  });
});
