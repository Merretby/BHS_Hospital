import { useParams } from 'react-router-dom'
import { PAGE_IDS, type PageId } from '../cms/model'
import { tx } from './i18n'
import { pageInfo } from './fields'
import { PageEditor } from './PageEditor'
import { Page, Panel } from './ui'

export default function ContentEdit() {
  const { id = '' } = useParams()
  if (id === 'settings' || !(PAGE_IDS as readonly string[]).includes(id)) return <Page title="Page not found" crumbs={[['Website content', '/admin/content']]}><Panel><p>{tx('This page is not part of the website.')}</p></Panel></Page>
  return <Page title={pageInfo(id as PageId).title} crumbs={[['Website content', '/admin/content']]}><PageEditor key={id} id={id as PageId} /></Page>
}
