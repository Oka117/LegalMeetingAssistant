'use client'
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EllipsisHorizontalIcon,
  LinkIcon,
  MapPinIcon,
} from '@heroicons/react/20/solid'

import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  Transition,
  TransitionChild,
} from '@headlessui/react'
import { Fragment, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'

import { api, type RouterOutputs } from '~/trpc/react'
const LOCALE = 'en-AU'
const TZ = 'Australia/Adelaide'
const monthYearFmt = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric', timeZone: TZ, })
const longDateFmt  = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: TZ, })
// const timeFmt      = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone: TZ, })
function classNames(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

type Meeting = RouterOutputs['meeting']['list'][number]
type MeetingMode = Meeting['mode']

type FormState = {
  title: string
  scheduledFor: string
  mode: MeetingMode
  location: string
  link: string
  description: string
}

const MEETING_MODE_OPTIONS: Array<{ value: MeetingMode; label: string }> = [
  { value: 'IN_PERSON', label: 'In-person' },
  { value: 'ONLINE', label: 'Online' },
  { value: 'HYBRID', label: 'Hybrid' },
]

const MODE_LABELS: Record<MeetingMode, string> = {
  IN_PERSON: 'In-person',
  ONLINE: 'Online',
  HYBRID: 'Hybrid',
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const pad = (value: number) => value.toString().padStart(2, '0')
const formatDateTimeDisplay = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`

const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1)

const addMonths = (date: Date, amount: number) =>
  new Date(date.getFullYear(), date.getMonth() + amount, 1)

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

const startOfWeek = (date: Date) => {
  const result = new Date(date)
  const day = result.getDay() // Sunday = 0
  const diff = (day + 6) % 7 // convert to Monday = 0
  result.setDate(result.getDate() - diff)
  result.setHours(0, 0, 0, 0)
  return result
}

const buildCalendarDays = (month: Date) => {
  const firstVisibleDay = startOfWeek(startOfMonth(month))
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(firstVisibleDay)
    date.setDate(firstVisibleDay.getDate() + index)
    return {
      date,
      isCurrentMonth: date.getMonth() === month.getMonth(),
      isToday: isSameDay(date, new Date()),
    }
  })
}

const toDateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

const formatMonthLabel = (date: Date) => monthYearFmt.format(date)
  // date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  

const formatLongDate = (date: Date) => longDateFmt.format(date)
  // date.toLocaleDateString(undefined, {
  //   weekday: 'long',
  //   month: 'long',
  //   day: 'numeric',
  //   year: 'numeric',
  // })

// const formatTime = (date: Date) => timeFmt.format(date)
  // date.toLocaleTimeString(undefined, {
  //   hour: '2-digit',
  //   minute: '2-digit',
  // })

const formatDatetimeLocal = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`

const getScheduledDate = (meeting: Meeting) => new Date(meeting.scheduledFor)

const defaultFormState = (date: Date): FormState => {
  const scheduled = new Date(date)
  scheduled.setHours(9, 0, 0, 0)
  return {
    title: '',
    scheduledFor: formatDatetimeLocal(scheduled),
    mode: 'IN_PERSON',
    location: '',
    link: '',
    description: '',
  }
}

export default function CalendarBox() {
  const router = useRouter()
  const [currentMonth, setCurrentMonth] = useState<Date>(() => startOfMonth(new Date()))
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date())
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  const [formState, setFormState] = useState<FormState>(() => defaultFormState(new Date()))
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const utils = api.useUtils()
  const meetingsQuery = api.meeting.list.useQuery()
  const createMeeting = api.meeting.create.useMutation({
    onSuccess: async (meeting) => {
      await utils.meeting.list.invalidate()
      const scheduledDate = getScheduledDate(meeting)
      setSelectedDate(scheduledDate)
      setCurrentMonth(startOfMonth(scheduledDate))
      closeForm()
    },
  })
  const updateMeeting = api.meeting.update.useMutation({
    onSuccess: async (meeting) => {
      await utils.meeting.list.invalidate()
      const scheduledDate = getScheduledDate(meeting)
      setSelectedDate(scheduledDate)
      setCurrentMonth(startOfMonth(scheduledDate))
      closeForm()
    },
  })
  const cancelMeeting = api.meeting.cancel.useMutation({
    onSuccess: async () => {
      await utils.meeting.list.invalidate()
    },
  })

  const isSubmitting = createMeeting.isPending || updateMeeting.isPending

  const meetingsByDate = useMemo(() => {
    const map = new Map<string, Meeting[]>()
    meetingsQuery.data?.forEach((meeting) => {
      const key = toDateKey(getScheduledDate(meeting))
      if (!map.has(key)) map.set(key, [])
      map.get(key)?.push(meeting)
    })
    map.forEach((entries) =>
      entries.sort(
        (a, b) => getScheduledDate(a).getTime() - getScheduledDate(b).getTime(),
      ),
    )
    return map
  }, [meetingsQuery.data])

  const selectedKey = toDateKey(selectedDate)
  const meetingsForSelectedDate = meetingsByDate.get(selectedKey) ?? []

  const days = useMemo(() => buildCalendarDays(currentMonth), [currentMonth])

  const openCreateForm = () => {
    setFormMode('create')
    setEditingMeeting(null)
    setFormState(defaultFormState(selectedDate))
    setFormError(null)
    setIsFormOpen(true)
  }

  const openEditForm = (meeting: Meeting) => {
    setFormMode('edit')
    setEditingMeeting(meeting)
    const scheduled = getScheduledDate(meeting)
    setFormState({
      title: meeting.title ?? '',
      scheduledFor: formatDatetimeLocal(scheduled),
      mode: meeting.mode,
      location: meeting.location ?? '',
      link: meeting.link ?? '',
      description: meeting.description ?? '',
    })
    setFormError(null)
    setIsFormOpen(true)
  }

  const closeForm = () => {
    // if (isSubmitting) return
    setIsFormOpen(false)
    setEditingMeeting(null)
    setFormError(null)
    setFormState(defaultFormState(selectedDate))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const title = formState.title.trim()
    if (!title) {
      setFormError('Please provide a meeting title.')
      return
    }

    const scheduledDate = new Date(formState.scheduledFor)
    if (Number.isNaN(scheduledDate.getTime())) {
      setFormError('Please choose a valid date and time.')
      return
    }
    
    const mode = formState.mode
    const location = formState.location.trim()
    const link = formState.link.trim()
    const description = formState.description.trim()

    if (mode === 'IN_PERSON' && !location) {
      setFormError('Please provide a location for in-person meetings.')
      return
    }

    if (mode === 'ONLINE' && !link) {
      setFormError('Please provide an online meeting link.')
      return
    }

    if (mode === 'HYBRID') {
      if (!location && !link) {
        setFormError('Please provide a location for hybrid meetings.')
        return
      }
      if (!link) {
        setFormError('Please provide an online meeting link for hybrid meetings.')
        return
      }
    }

    const payload = {
      title,
      scheduledFor: scheduledDate.toISOString(),
      mode,
      location: mode === 'ONLINE' ? null : location ? location : null,
      link: mode === 'IN_PERSON' ? null : link ? link : null,
      description: description ? description : null,
    }

    try {
      if (formMode === 'create') {
        await createMeeting.mutateAsync(payload)
      } else if (editingMeeting) {
        await updateMeeting.mutateAsync({ id: editingMeeting.id, ...payload })
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Failed to save meeting.')
    }
  }

  const handleCancelMeeting = async (meeting: Meeting) => {
    setActionError(null)
    const confirmed = window.confirm(`Cancel meeting "${meeting.title ?? 'Untitled'}"?`)
    if (!confirmed) return

    try {
      await cancelMeeting.mutateAsync({ id: meeting.id })
      if (meetingsForSelectedDate.length <= 1) {
        setSelectedDate(new Date())
        setCurrentMonth(startOfMonth(new Date()))
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to cancel meeting.')
    }
  }

  const handleMeetingNavigation = (meetingId: string) => {
    router.push(`/meeting?meetingId=${meetingId}`)
  }

  const showLocationField = formState.mode !== 'ONLINE'
  const showLinkField = formState.mode !== 'IN_PERSON'
  // mode placeholder
  const getLocationPlaceholder = (mode: MeetingMode) =>
  mode === 'IN_PERSON'
    ? 'Must have a location for in-person meeting'
    : 'Must have a location and an online link for Hybird meeting'

const getLinkPlaceholder = (mode: MeetingMode) =>
  mode === 'ONLINE'
    ? 'Must have an onlijne link for online meeting'
    : 'Must have a location and an online link for Hybird meeting'
  return (
    <div>
      <h2 className="text-4xl font-semibold text-gray-900">Calendar</h2>
      <p className="mt-1 text-xl text-gray-500">Select a date to view and manage meetings.</p>
      <div className="lg:grid lg:grid-cols-12 lg:gap-x-16">
        <div className="mt-10 text-center lg:col-start-1 lg:col-end-5 lg:mt-9">
          <div className="flex items-center justify-between text-gray-900">
            <button
              type="button"
              onClick={() => setCurrentMonth((month) => addMonths(month, -1))}
              className="-m-1.5 flex flex-none items-center justify-center rounded-md p-1.5 text-gray-400 hover:text-gray-500"
            >
              <span className="sr-only">Previous month</span>
              <ChevronLeftIcon aria-hidden="true" className="size-5" />
            </button>
            <div className="text-sm font-semibold" suppressHydrationWarning>{formatMonthLabel(currentMonth)}</div>
            <button
              type="button"
              onClick={() => setCurrentMonth((month) => addMonths(month, 1))}
              className="-m-1.5 flex flex-none items-center justify-center rounded-md p-1.5 text-gray-400 hover:text-gray-500"
            >
              <span className="sr-only">Next month</span>
              <ChevronRightIcon aria-hidden="true" className="size-5" />
            </button>
          </div>
          <div className="mt-6 grid grid-cols-7 text-xs/6 text-gray-500">
            {WEEKDAY_LABELS.map((label) => (
              <div key={label}>{label}</div>
            ))}
          </div>
          <div className="isolate mt-2 grid grid-cols-7 gap-px rounded-lg bg-gray-200 text-sm shadow-sm ring-1 ring-gray-200">
            {days.map((day, dayIdx) => {
              const key = toDateKey(day.date)
              const isSelected = key === selectedKey
              const hasMeetings = (meetingsByDate.get(key) ?? []).length > 0
              const rounding =
                dayIdx === 0
                  ? 'rounded-tl-lg'
                  : dayIdx === 6
                    ? 'rounded-tr-lg'
                    : dayIdx === days.length - 7
                      ? 'rounded-bl-lg'
                      : dayIdx === days.length - 1
                        ? 'rounded-br-lg'
                        : ''

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    const nextDate = new Date(day.date)
                    setSelectedDate(nextDate)
                    setCurrentMonth(startOfMonth(nextDate))
                  }}
                  className={classNames(
                    'relative flex flex-col items-center py-1.5 focus:z-10',
                    rounding,
                    day.isCurrentMonth ? 'bg-white text-gray-900' : 'bg-gray-50 text-gray-400',
                    !isSelected && 'hover:bg-gray-100',
                    isSelected && 'bg-indigo-600 font-semibold text-white hover:bg-indigo-500',
                    day.isToday && !isSelected && 'font-semibold text-indigo-600',
                  )}
                >
                  <time
                    dateTime={key}
                    className={classNames(
                      'mx-auto flex size-8 items-center justify-center rounded-full',
                      isSelected && 'bg-indigo-700 text-white',
                      day.isToday && !isSelected && 'text-indigo-600',
                    )}
                  >
                    {day.date.getDate()}
                  </time>
                  {hasMeetings ? (
                    <span
                      className={classNames(
                        'mt-1 h-1.5 w-1.5 rounded-full',
                        isSelected ? 'bg-white' : 'bg-indigo-600',
                      )}
                    />
                  ) : (
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-transparent" />
                  )}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="mt-8 w-full rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Add event
          </button>
        </div>
        <div className="mt-4 lg:col-start-5 lg:col-end-13 lg:mt-0">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900" suppressHydrationWarning>{formatLongDate(selectedDate)}</h3>
            <span className="text-sm text-gray-500">
              {meetingsForSelectedDate.length} meeting{meetingsForSelectedDate.length === 1 ? '' : 's'}
            </span>
          </div>
          {actionError && <p className="mt-2 text-sm text-red-600">{actionError}</p>}
          <ol className="mt-4 divide-y divide-gray-100 text-sm/6">
            {meetingsQuery.isLoading ? (
              <li className="py-6 text-center text-sm text-gray-500">Loading meetings…</li>
            ) : meetingsQuery.isError ? (
              <li className="py-6 text-center text-sm text-red-600">
                Unable to load meetings. Please try again.
              </li>
            ) : meetingsForSelectedDate.length === 0 ? (
              <li className="py-6 text-center text-xl text-gray-500">No meetings scheduled for this date.</li>
            ) : (
              meetingsForSelectedDate.map((meeting) => {
                const scheduledDate = getScheduledDate(meeting)
                // const isoDate = scheduledDate.toISOString()
                const displayDate = formatDateTimeDisplay(scheduledDate)
                const machineDate = formatDatetimeLocal(scheduledDate)

                return (
                  <li key={meeting.id} className="relative flex gap-x-6 py-6">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => handleMeetingNavigation(meeting.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          handleMeetingNavigation(meeting.id)
                        }
                      }}
                      className="flex w-full cursor-pointer flex-col gap-y-2 rounded-lg px-1 py-1 pr-10 text-left transition hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                    >
                    <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-base font-semibold text-gray-900">
                          {meeting.title ?? 'Untitled meeting'}
                        </h4>
                        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-indigo-700">
                          {MODE_LABELS[meeting.mode]}
                        </span>
                      </div>
                      <dl className="flex flex-col gap-y-2 text-gray-500 xl:flex-row xl:items-center xl:gap-x-6">
                        <div className="flex items-center gap-x-2">
                          <CalendarIcon aria-hidden="true" className="size-5 text-gray-400" />
                          <time dateTime={machineDate} suppressHydrationWarning>
                            {displayDate}
                          </time>
                        </div>
                        {meeting.location && (
                          <div className="flex items-center gap-x-2">
                            <MapPinIcon aria-hidden="true" className="size-5 text-gray-400" />
                            <span>{meeting.location}</span>
                          </div>
                        )}
                        {meeting.link && (
                          <div className="flex items-center gap-x-2">
                            <LinkIcon aria-hidden="true" className="size-5 text-gray-400" />
                            <a
                              href={meeting.link}
                              onClick={(event) => event.stopPropagation()}
                              className="text-indigo-600 hover:text-indigo-500 hover:underline"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Join online
                            </a>
                          </div>
                        )}
                        <span className="text-xs uppercase tracking-wide text-gray-400">ID: {meeting.id}</span>
                      </dl>
                      {meeting.description && (
                        <p className="text-sm text-gray-600">{meeting.description}</p>
                      )}
                    </div>
                    <Menu as="div" className="absolute top-6 right-0">
                      <MenuButton
                        onClick={(event) => event.stopPropagation()}
                        className="relative flex items-center rounded-full p-1 text-gray-500 hover:text-gray-600"
                      >
                        <span className="absolute -inset-2" />
                        <span className="sr-only">Open options</span>
                        <EllipsisHorizontalIcon aria-hidden="true" className="size-5" />
                      </MenuButton>
                      <Transition
                        as={Fragment}
                        enter="transition ease-out duration-100"
                        enterFrom="transform scale-95 opacity-0"
                        enterTo="transform scale-100 opacity-100"
                        leave="transition ease-in duration-75"
                        leaveFrom="transform scale-100 opacity-100"
                        leaveTo="transform scale-95 opacity-0"
                      >
                         <MenuItems className="absolute right-0 z-10 mt-2 w-40 origin-top-right rounded-md bg-white py-1 text-sm text-gray-700 shadow-lg ring-1 ring-black/5 focus:outline-none">
                          <MenuItem>
                            {({ active, close }) => (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  close()
                                  openEditForm(meeting)
                                }}
                                className={classNames(
                                  'flex w-full px-4 py-2 text-left',
                                  active ? 'bg-gray-100 text-gray-900' : 'text-gray-700',
                                )}
                              >
                                Edit
                              </button>
                            )}
                          </MenuItem>
                          <MenuItem disabled={cancelMeeting.isPending}>
                            {({ active, close }) => (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  close()
                                  void handleCancelMeeting(meeting)
                                }}
                                className={classNames(
                                  'flex w-full px-4 py-2 text-left',
                                  active ? 'bg-gray-100 text-red-600' : 'text-red-600',
                                  cancelMeeting.isPending && 'opacity-50',
                                )}
                                disabled={cancelMeeting.isPending}
                              >
                                Cancel
                              </button>
                            )}
                          </MenuItem>
                        </MenuItems>
                      </Transition>
                    </Menu>
                  </li>
                )
              })
            )}
          </ol>
        </div>
      </div>
      <Transition show={isFormOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={closeForm}>
          <DialogBackdrop className="fixed inset-0 bg-black/40" />
          <div className="fixed inset-0 flex items-center justify-center p-4">
            <TransitionChild
              enter="ease-out duration-200"
              enterFrom="translate-y-4 opacity-0 sm:translate-y-0 sm:scale-95"
              enterTo="translate-y-0 opacity-100 sm:scale-100"
              leave="ease-in duration-150"
              leaveFrom="translate-y-0 opacity-100 sm:scale-100"
              leaveTo="translate-y-4 opacity-0 sm:translate-y-0 sm:scale-95"
            >
              <DialogPanel className="w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 shadow-xl">
                <DialogTitle className="text-lg font-semibold text-gray-900">
                  {formMode === 'create' ? 'Create meeting' : 'Edit meeting'}
                </DialogTitle>
                <p className="mt-1 text-sm text-gray-500">
                  Meetings created here can be opened for live transcription and note taking.
                </p>
                {formError && <p className="mt-3 text-sm text-red-600">{formError}</p>}
                <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
                  <div>
                    <label htmlFor="meeting-title" className="block text-sm font-medium text-gray-700">
                      Title
                    </label>
                    <input
                      id="meeting-title"
                      name="title"
                      value={formState.title}
                      onChange={(event) =>
                        setFormState((prev) => ({ ...prev, title: event.target.value }))
                      }
                      required
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="e.g. Client consultation"
                    />
                  </div>
                  <div>
                    <label htmlFor="meeting-datetime" className="block text-sm font-medium text-gray-700">
                      Date &amp; time
                    </label>
                    <input
                      id="meeting-datetime"
                      name="scheduledFor"
                      type="datetime-local"
                      value={formState.scheduledFor}
                      onChange={(event) =>
                        setFormState((prev) => ({ ...prev, scheduledFor: event.target.value }))
                      }
                      required
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="meeting-mode" className="block text-sm font-medium text-gray-700">
                      Meeting Type
                    </label>
                    <select
                      id="meeting-mode"
                      name="mode"
                      value={formState.mode}
                      onChange={(event) => {
                        const value = event.target.value as MeetingMode
                        setFormState((prev) => ({
                          ...prev,
                          mode: value,
                          location: value === 'ONLINE' ? '' : prev.location,
                          link: value === 'IN_PERSON' ? '' : prev.link,
                        }))
                      }}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    >
                      {MEETING_MODE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {showLocationField && (
                    <div>
                      <label htmlFor="meeting-location" className="block text-sm font-medium text-gray-700">
                        Location
                      </label>
                      <input
                        id="meeting-location"
                        name="location"
                        value={formState.location}
                        onChange={(event) =>
                          setFormState((prev) => ({ ...prev, location: event.target.value }))
                        }
                        required={formState.mode !== 'ONLINE'}
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder={getLocationPlaceholder(formState.mode)}
                        // placeholder={formState.mode === 'HYBRID' ? 'Required' : 'Must have a location for in-person meetings'}
                      />
                    </div>
                  )}
                  {showLinkField && (
                    <div>
                      <label htmlFor="meeting-link" className="block text-sm font-medium text-gray-700">
                        Online meeting link
                      </label>
                      <input
                        id="meeting-link"
                        name="link"
                        value={formState.link}
                        onChange={(event) =>
                          setFormState((prev) => ({ ...prev, link: event.target.value }))
                        }
                        required={formState.mode !== 'IN_PERSON'}
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder={getLinkPlaceholder(formState.mode)}
                        // placeholder={formState.mode === 'HYBRID' ? 'Required' : 'Must have a link for online meetings'}
                      />
                    </div>
                  )}
                  <div>
                    <label htmlFor="meeting-description" className="block text-sm font-medium text-gray-700">
                      Notes
                    </label>
                    <textarea
                      id="meeting-description"
                      name="description"
                      value={formState.description}
                      onChange={(event) =>
                        setFormState((prev) => ({ ...prev, description: event.target.value }))
                      }
                      rows={3}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="e.g. Meeting topic, related sources, attendence"
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={closeForm}
                      disabled={isSubmitting}
                      className="rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? 'Saving…' : formMode === 'create' ? 'Create meeting' : 'Save changes'}
                    </button>
                  </div>
                </form>
              </DialogPanel>
            </TransitionChild>
          </div>
        </Dialog>
      </Transition>
    </div>
  )
}
