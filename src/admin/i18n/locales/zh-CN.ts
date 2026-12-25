import { plural, type DeepPartial } from '../messages'
import type { Messages } from './en'

/**
 * Simplified Chinese catalog. `common.save` / `common.cancel` are intentionally
 * left for the shell migration phase, which also proves the per-key fallback to
 * English while a translation is still in progress.
 */
export const zhCN: DeepPartial<Messages> = {
  common: {
    pluginsInError: plural({ other: '{count} 个插件需要处理' }),
  },
  account: {
    title: '账号',
    sectionsLabel: '账号分区',
    tabs: {
      overview: '概览',
      sessions: '活跃设备',
      activity: '登录记录',
    },
    overview: {
      signInDetails: '登录信息',
      accountProtection: '账号保护',
      preferences: '偏好设置',
    },
    preferences: {
      languageLabel: '界面语言',
      languageDescription: '管理后台界面使用的语言。',
      languageSaved: '界面语言已更新。',
      languageSaveFailed: '无法保存语言偏好。',
    },
  },
}
