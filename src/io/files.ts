import { invoke, isTauri } from '@tauri-apps/api/core'

export const limit = 64 * 1024 * 1024
export const accept = '.ai,.pdf,.svg,.jun,.json,.png,.jpg,.jpeg,.webp'
export const native = isTauri()

export async function openNative() {
    const file = await invoke<{ name: string; data: string } | null>('open_artwork')
    if (file) return new File([Uint8Array.from(atob(file.data), c => c.charCodeAt(0))], file.name)
}

export function dataURL(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
    })
}

export async function writeFile(title: string, format: 'jun' | 'svg' | 'png', blob: Blob) {
    const name = title.replace(/[<>:"/\\|?*]/g, '_').trim() || 'Jun'
    if (blob.size > limit) throw Error('limit')
    if (native) {
        const data = (await dataURL(blob)).split(',')[1]
        return invoke<boolean>('save_artwork', { name, format, data })
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name + '.' + format
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    return true
}
