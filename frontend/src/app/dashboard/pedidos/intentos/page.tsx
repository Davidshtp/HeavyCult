import { Suspense } from 'react';
import { DropiSubmissionPanel } from '@/components/dashboard/pedidos/dropi-submission-panel';
export default function SubmissionPage(){return <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-white/5"/>}><DropiSubmissionPanel/></Suspense>;}
