import { del, get, setMany } from 'idb-keyval'
import { invoke } from '@tauri-apps/api/core'
import type { Session, TabInfo } from '@/editor/documents'
import { native } from './files'

const indexKey = 'jun:workspace:v2'
const tabKey = (id: string) => 'jun:tab:' + id
const written = new Map<string, string>()
let queue = Promise.resolve()

export async function loadSession(): Promise<Session | string | undefined> {
    const raw = native ? await invoke<string | null>('load_session') : await get<string>(indexKey)
    if (!raw) return native ? undefined : get<string>('jun:recovery:v1')
    const data = JSON.parse(raw)
    // Older desktop releases kept a single .jun project in recovery.jun.
    if (data.version === 1) return raw
    if (data.version !== 2 || !Array.isArray(data.tabs) || !data.tabs.length) throw Error('invalid')
    const ids = new Set<string>()
    const tabs = await Promise.all(data.tabs.map(async (t: TabInfo) => {
        if (!/^[a-f0-9]{32}$/.test(t.id) || ids.has(t.id) || typeof t.name !== 'string') throw Error('invalid')
        ids.add(t.id)
        const project = native ? await invoke<string>('load_session', { id: t.id }) : await get<string>(tabKey(t.id))
        if (!project) throw Error('invalid')
        return { id: t.id, name: t.name, dirty: !!t.dirty, project }
    }))
    for (const { id, project } of tabs) written.set(id, project)
    return { tabs, active: data.active }
}

async function write(session: Session, closedId?: string) {
    const tabs = session.tabs.map(({ id, name, dirty }) => ({ id, name, dirty }))
    const index = JSON.stringify({ version: 2, active: session.active, tabs })
    const changed = session.tabs.filter(t => written.get(t.id) !== t.project)
    const closed = closedId ? [closedId] : []
    if (native) {
        // Publish the tab list only once every project it references is on disk.
        for (const { id, project } of changed) await invoke('save_session', { id, project })
        await invoke('save_session', { project: index, closed })
    } else {
        const updates: [string, string][] = changed.map(t => [tabKey(t.id), t.project])
        await setMany([...updates, [indexKey, index]])
        for (const id of closed) await del(tabKey(id))
    }
    for (const { id, project } of changed) written.set(id, project)
    for (const id of closed) written.delete(id)
}

export function saveSession(session: Session, closedId?: string) {
    queue = queue.catch(() => {}).then(() => write(session, closedId))
    return queue
}
