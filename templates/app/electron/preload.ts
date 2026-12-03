import { contextBridge, ipcRenderer } from 'electron'
import type { WindowApi } from '../shared/types'

const api: WindowApi = {
  app: {
    getVersion: () => ipcRenderer.invoke('app:version'),
  },
}

contextBridge.exposeInMainWorld('api', api)
