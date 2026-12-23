import { downloadFile } from "./download-file";

describe("downloadFile", () => {
  it("saves the file under the given name and cleans up", () => {
    const createObjectUrl = jest.fn(() => "blob:fake");
    const revokeObjectUrl = jest.fn();
    Object.assign(URL, { createObjectURL: createObjectUrl, revokeObjectURL: revokeObjectUrl });
    const clickSpy = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const blob = new Blob(["a,b"]);

    downloadFile(blob, "registrations.csv");

    expect(createObjectUrl).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    const clickedLink = clickSpy.mock.contexts[0] as HTMLAnchorElement;
    expect(clickedLink.download).toBe("registrations.csv");
    expect(revokeObjectUrl).toHaveBeenCalledWith("blob:fake");
    expect(document.querySelector("a[download]")).toBeNull();
    clickSpy.mockRestore();
  });
});
