import React, { useEffect, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import axios from 'axios';
import dayjs from 'dayjs';
import { AuthProvider } from '../contexts/AuthContext';
import ProtectedRoute from '../components/ProtectedRoute';

type EventInput = { id?: number; title: string; start: string; end: string; extendedProps: any };

interface ScheduleBoardProps {
  auth?: {
    user?: any;
  };
  groupId?: string;
}

function ScheduleBoardInner({ groupId }: { groupId?: string }) {
  const [events, setEvents] = useState<EventInput[]>([]);
  const calRef = useRef<FullCalendar | null>(null);

  const load = async (from?: string, to?: string) => {
    const res = await axios.get(`/api/groups/${groupId}/schedule`, { params: { from, to } });
    setEvents(res.data);
  };

  useEffect(()=>{ load(); }, [groupId]);

  const save = async (evts: EventInput[]) => {
    await axios.post(`/api/groups/${groupId}/schedule`, {
      events: evts.map(e=>({
        id: e.id,
        role_id: e.extendedProps.role_id,
        provider_id: e.extendedProps.provider_id,
        start: e.start,
        end: e.end,
        source: 'manual'
      }))
    });
  };

  return (
    <div className="p-4">
      <div className="flex gap-2 mb-2">
        <a className="btn" href={`/groups/${groupId}/calendar.ics`} target="_blank" rel="noreferrer">ICS Feed</a>
        <button className="btn" onClick={async()=>{
          const start = dayjs().startOf('month').toISOString();
          const end = dayjs().endOf('month').add(1,'month').toISOString();
          await axios.post(`/api/groups/${groupId}/schedule/autofill`, { from: start, to: end, role_id: 1 });
          await load();
        }}>Autofill (Primary)</button>
        <a className="btn" href={`/groups/${groupId}/rules`}>Rules</a>
      </div>

      <FullCalendar
        ref={calRef as any}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        editable
        eventDurationEditable
        eventStartEditable
        events={events as any}
        eventDrop={async (info)=>{
          const e = info.event;
          const updated: EventInput = {
            id: Number(e.id),
            title: e.title,
            start: e.start!.toISOString(),
            end: e.end!.toISOString(),
            extendedProps: e.extendedProps
          };
          await save([updated]);
        }}
        eventResize={async (info)=>{
          const e = info.event;
          const updated: EventInput = {
            id: Number(e.id),
            title: e.title,
            start: e.start!.toISOString(),
            end: e.end!.toISOString(),
            extendedProps: e.extendedProps
          };
          await save([updated]);
        }}
        datesSet={async(arg)=>{
          await load(arg.start.toISOString(), arg.end.toISOString());
        }}
        height="85vh"
      />
    </div>
  );
}

export default function ScheduleBoard({ auth, groupId }: ScheduleBoardProps) {
  return (
    <AuthProvider initialUser={auth?.user}>
      <ProtectedRoute>
        <ScheduleBoardInner groupId={groupId} />
      </ProtectedRoute>
    </AuthProvider>
  );
}
