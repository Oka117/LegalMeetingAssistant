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
// Local React utilities and Next.js navigation helper
import { Fragment, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
// Typed tRPC hooks expose meeting queries and mutations
import { api, type RouterOutputs } from '~/trpc/react'
// Configure reusable locale aware date formatters
const LOCALE = 'en-AU'
const TZ = 'Australia/Adelaide'
const monthYearFmt = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric', timeZone: TZ, })
const longDateFmt  = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: TZ, })
// const timeFmt      = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone: TZ, })
// Tailwind-friendly helper that joins truthy class names
function classNames(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

type Meeting = RouterOutputs['meeting']['list'][number]
type MeetingMode = Meeting['mode']

// Structure used to hold form values within local state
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

// Helper that pads numbers to two digits for consistent formatting
const pad = (value: number) => value.toString().padStart(2, '0')
// Format a meeting timestamp for the list view card text
const formatDateTimeDisplay = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
// Determine the first day of the provided month
const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1)
// Create a copy of the date shifted by a number of calendar months
const addMonths = (date: Date, amount: number) =>
  new Date(date.getFullYear(), date.getMonth() + amount, 1)
// Compare two Date objects using only the date portion
const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate()

// Roll the provided date back to the Monday of that week
const startOfWeek = (date: Date) => {
  const result = new Date(date)
  const day = result.getDay() // Sunday = 0
  const diff = (day + 6) % 7 // convert to Monday = 0
  result.setDate(result.getDate() - diff)
  result.setHours(0, 0, 0, 0)
  return result
}
// Generate 42 sequential day objects to fill the calendar grid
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
// Provide a consistent key format for grouping dates
const toDateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
// Render the visible month label above the calendar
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

// Convert a Date to the string format expected by datetime-local inputs
const formatDatetimeLocal = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`
// Parse the meeting's scheduled timestamp into a Date instance
const getScheduledDate = (meeting: Meeting) => new Date(meeting.scheduledFor)
// Establish default values for a new meeting form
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
  // Currently visible month at the top of the calendar
  const [currentMonth, setCurrentMonth] = useState<Date>(() => startOfMonth(new Date()))
  // Day that the user has selected in the grid
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date())
  // Controls whether the create/edit dialog is open
  const [isFormOpen, setIsFormOpen] = useState(false)
  // Indicates whether the dialog is creating a new meeting or editing an existing one
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  // Working copy of the form values
  const [formState, setFormState] = useState<FormState>(() => defaultFormState(new Date()))
  // Meeting currently being edited (null when creating a new meeting)
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null)
  // Validation or mutation error to show inside the dialog
  const [formError, setFormError] = useState<string | null>(null)
  // Error to display above the meeting list when an action fails
  const [actionError, setActionError] = useState<string | null>(null)
   // Shared tRPC utils for cache invalidation after mutations
  const utils = api.useUtils()
  // Fetch the full list of meetings to populate the calendar
  const meetingsQuery = api.meeting.list.useQuery()
  // Mutation used to create a brand-new meeting entry
  const createMeeting = api.meeting.create.useMutation({
    onSuccess: async (meeting) => {
      await utils.meeting.list.invalidate()
      const scheduledDate = getScheduledDate(meeting)
      setSelectedDate(scheduledDate)
      setCurrentMonth(startOfMonth(scheduledDate))
      closeForm()
    },
  })
  // Mutation used to apply edits to an existing meeting
  const updateMeeting = api.meeting.update.useMutation({
    onSuccess: async (meeting) => {
      await utils.meeting.list.invalidate()
      const scheduledDate = getScheduledDate(meeting)
      setSelectedDate(scheduledDate)
      setCurrentMonth(startOfMonth(scheduledDate))
      closeForm()
    },
  })
  // Mutation for marking a meeting as cancelled
  const cancelMeeting = api.meeting.cancel.useMutation({
    onSuccess: async () => {
      await utils.meeting.list.invalidate()
    },
  })
  // When either mutation is pending, disable submit buttons
  const isSubmitting = createMeeting.isPending || updateMeeting.isPending
   // Cache meetings in a map keyed by date for quick lookup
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
  // Build the 6x7 grid whenever the month state changes
  const days = useMemo(() => buildCalendarDays(currentMonth), [currentMonth])
  // Prepare the dialog for capturing a brand-new meeting
  const openCreateForm = () => {
    setFormMode('create')
    setEditingMeeting(null)
    setFormState(defaultFormState(selectedDate))
    setFormError(null)
    setIsFormOpen(true)
  }
  // Load an existing meeting into the form for editing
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
  // Reset the dialog state and hide it from view
  const closeForm = () => {
    // if (isSubmitting) return
    setIsFormOpen(false)
    setEditingMeeting(null)
    setFormError(null)
    setFormState(defaultFormState(selectedDate))
  }
  // Validate input and send create/update requests to the server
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
  // Prompt the user for confirmation before cancelling a meeting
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
  // Placeholder helper text adjusts based on the meeting mode requirements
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
          {/* Grid of selectable day buttons */}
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
          {/* Trigger button to open the create meeting dialog */}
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
                    {/* Clickable meeting leading into the specific meeting transcipt page */}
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
                    {/* Overflow menu that exposes edit and cancel actions */}
                    <Menu as="div" className="absolute top-6 right-0">
                      {/* Button that reveals the meeting action menu */}
                      <MenuButton
                        onClick={(event) => event.stopPropagation()}
                        className="relative flex items-center rounded-full p-1 text-gray-500 hover:text-gray-600"
                      >
                        <span className="absolute -inset-2" />
                        <span className="sr-only">Open options</span>
                        <EllipsisHorizontalIcon aria-hidden="true" className="size-5" />
                      </MenuButton>
                      {/* Fade/drop animation for the action menu */}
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
                          {/* Option to open the meeting in edit mode */}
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
                          {/* Option to cancel the meeting entirely */}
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
      {/* Meeting create/edit dialog */}
      <Transition show={isFormOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={closeForm}>
          {/* Dimmed overlay behind the modal */}
          <DialogBackdrop className="fixed inset-0 bg-black/40" />
          <div className="fixed inset-0 flex items-center justify-center p-4">
            {/* Animated wrapper for the dialog panel */}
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
                  {/* Meeting title field */}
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
                  {/* Scheduled date and time */}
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
                  {/* Meeting mode selector updates available fields below */}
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
                  {/* Location entry for in-person or hybrid meetings */}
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
                        
                      />
                    </div>
                  )}
                  {/* Link entry for online or hybrid meetings */}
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
                        
                      />
                    </div>
                  )}
                  {/* Optional meeting notes */}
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
                   {/* Dialog action buttons */}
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
