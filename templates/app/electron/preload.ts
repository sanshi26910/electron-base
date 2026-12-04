import { contextBridge, ipcRenderer } from 'electron'
import type { WindowApi } from '../shared/types'

const api: WindowApi = {
  app: {
    getVersion: () => ipcRenderer.invoke('app:version'),
  },
  log: {
    dir: () => ipcRenderer.invoke('log:dir'),
  },
}

contextBridge.exposeInMainWorld('api', api)
