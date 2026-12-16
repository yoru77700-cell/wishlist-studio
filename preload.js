"use strict";
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("wishlist", Object.freeze({
  readItems: () => ipcRenderer.invoke("items:read"),
  writeItems: items => ipcRenderer.invoke("items:write", items),
  saveKey: key => ipcRenderer.invoke("key:save", key),
  keyStatus: () => ipcRenderer.invoke("key:status"),
  complete: request => ipcRenderer.invoke("ai:complete", request)
}));
