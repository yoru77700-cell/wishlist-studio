"use strict";
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("wishlist", Object.freeze({
  items: Object.freeze({
    list: () => ipcRenderer.invoke("items:list"),
    create: input => ipcRenderer.invoke("items:create", input),
    update: (id, input) => ipcRenderer.invoke("items:update", id, input),
    remove: id => ipcRenderer.invoke("items:remove", id)
  }),
  settings: Object.freeze({
    get: () => ipcRenderer.invoke("settings:get"),
    save: value => ipcRenderer.invoke("settings:save", value),
    keyStatus: provider => ipcRenderer.invoke("settings:key-status", provider),
    saveKey: (provider, key) => ipcRenderer.invoke("settings:key-save", provider, key)
  }),
  ai: Object.freeze({ complete: input => ipcRenderer.invoke("ai:complete", input) }),
  shell: Object.freeze({ openExternal: url => ipcRenderer.invoke("shell:open", url) })
}));
