/** 渲染进程调用主进程能力的唯一入口，业务代码不直接写 window.api */

export const getVersion = (): Promise<string> => window.api.app.getVersion()

export const getLogDir = (): Promise<string> => window.api.log.dir()
