import { invoke, isTauri } from '@tauri-apps/api/core'

export const accept = '.ai,.pdf,.svg,.jun,.json,.png,.jpg,.jpeg,.webp'
export const native = isTauri()

export async function openNative() {
    const file = await invoke<{ name: string; data: string } | null>('open_artwork')
    if (!file) return
    // Avoid materializing an intermediate array of characters for large files.
    const binary = atob(file.data)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return new File([bytes], file.name)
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
