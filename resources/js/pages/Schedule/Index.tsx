import React, { useState, useEffect } from 'react'
import { Head, usePage } from '@inertiajs/react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { GroupData, ProviderData, RoleData } from '../../types/generated'

interface ScheduleIndexProps {
  group: GroupData
  providers: ProviderData[]
  roles: RoleData[]
}

export default function ScheduleIndex({ group, providers, roles }: ScheduleIndexProps) {
  const [events, setEvents] = useState([])
  const [selectedProvider, setSelectedProvider] = useState<number | null>(null)
  const [selectedRole, setSelectedRole] = useState<number | null>(null)

  const fetchEvents = async (start: Date, end: Date) => {
    try {
      const response = await fetch(`/api/groups/${group.id}/schedule?from=${start.toISOString()}&to=${end.toISOString()}`)
      const data = await response.json()
      setEvents(data)
    } catch (error) {
      console.error('Failed to fetch events:', error)
    }
  }

  const handleDateSelect = (selectInfo: any) => {
    if (!selectedProvider || !selectedRole) {
      alert('Please select a provider and role first')
      return
    }

    const title = `${roles.find(r => r.id === selectedRole)?.name}: ${providers.find(p => p.id === selectedProvider)?.name}`
    
    const event = {
      title,
      start: selectInfo.start,
      end: selectInfo.end,
      extendedProps: {
        provider_id: selectedProvider,
        role_id: selectedRole
      }
    }

    // Add temporarily to calendar
    selectInfo.view.calendar.addEvent(event)

    // Save to backend
    saveEvent(event)
  }

  const handleEventDrop = (dropInfo: any) => {
    const event = dropInfo.event
    saveEvent({
      id: event.id,
      title: event.title,
      start: event.start,
      end: event.end,
      extendedProps: event.extendedProps
    })
  }

  const saveEvent = async (eventData: any) => {
    try {
      await fetch(`/api/groups/${group.id}/schedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        },
        body: JSON.stringify({
          events: [{
            id: eventData.id,
            role_id: eventData.extendedProps.role_id,
            provider_id: eventData.extendedProps.provider_id,
            start_at: eventData.start,
            end_at: eventData.end,
            source: 'manual'
          }]
        })
      })
    } catch (error) {
      console.error('Failed to save event:', error)
    }
  }

  const handleEventClick = (clickInfo: any) => {
    if (confirm('Delete this assignment?')) {
      fetch(`/api/assignments/${clickInfo.event.id}`, {
        method: 'DELETE',
        headers: {
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        }
      }).then(() => {
        clickInfo.event.remove()
      })
    }
  }

  const autofillSchedule = async () => {
    if (!selectedRole) {
      alert('Please select a role to autofill')
      return
    }

    const from = prompt('Start date (YYYY-MM-DD):')
    const to = prompt('End date (YYYY-MM-DD):')
    
    if (!from || !to) return

    try {
      const response = await fetch(`/api/groups/${group.id}/schedule/autofill`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        },
        body: JSON.stringify({
          role_id: selectedRole,
          from,
          to
        })
      })
      
      const result = await response.json()
      alert(`Created ${result.created} assignments`)
      
      // Refresh calendar
      window.location.reload()
    } catch (error) {
      console.error('Failed to autofill:', error)
    }
  }

  return (
    <>
      <Head title={`Schedule - ${group.name}`} />
      
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900">{group.name} Schedule</h1>
            <p className="mt-2 text-gray-600">Manage call schedules and assignments</p>
          </div>

          {/* Controls */}
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Provider
                </label>
                <select 
                  className="w-full rounded-md border-gray-300 shadow-sm"
                  value={selectedProvider || ''}
                  onChange={(e) => setSelectedProvider(Number(e.target.value) || null)}
                >
                  <option value="">Select Provider...</option>
                  {providers.map(provider => (
                    <option key={provider.id} value={provider.id}>
                      {provider.name} ({provider.type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Role
                </label>
                <select 
                  className="w-full rounded-md border-gray-300 shadow-sm"
                  value={selectedRole || ''}
                  onChange={(e) => setSelectedRole(Number(e.target.value) || null)}
                >
                  <option value="">Select Role...</option>
                  {roles.map(role => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={autofillSchedule}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  disabled={!selectedRole}
                >
                  Auto-fill Schedule
                </button>
              </div>
            </div>
          </div>

          {/* Calendar */}
          <div className="bg-white shadow rounded-lg p-6">
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,timeGridDay'
              }}
              initialView="dayGridMonth"
              selectable={true}
              selectMirror={true}
              editable={true}
              events={events}
              select={handleDateSelect}
              eventDrop={handleEventDrop}
              eventClick={handleEventClick}
              datesSet={(arg) => fetchEvents(arg.start, arg.end)}
              height="auto"
              eventDisplay="block"
              dayMaxEvents={3}
            />
          </div>
        </div>
      </div>
    </>
  )
}
