'use client'
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EllipsisHorizontalIcon,
  MapPinIcon,
} from '@heroicons/react/20/solid'
// import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react'

// const meetings = [
//   {
//     id: 1,
//     date: 'January 10th, 2022',
//     time: '5:00 PM',
//     datetime: '2022-01-10T17:00',
//     name: 'Leslie Alexander',
//     imageUrl:
//       'https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
//     location: 'Starbucks',
//   },
//   {
//     id: 2,
//     date: 'January 12th, 2022',
//     time: '3:00 PM',
//     datetime: '2022-01-12T15:00',
//     name: 'Michael Foster',
//     imageUrl:
//       'https://images.unsplash.com/photo-1519244703995-f4e0f30006d5?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
//     location: 'Tim Hortons',
//   },
//   {
//     id: 3,
//     date: 'January 12th, 2022',
//     time: '5:00 PM',
//     datetime: '2022-01-12T17:00',
//     name: 'Dries Vincent',
//     imageUrl:
//       'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
//     location: 'Costa Coffee at Braehead',
//   },
//   {
//     id: 4,
//     date: 'January 14th, 2022',
//     time: '10:00 AM',
//     datetime: '2022-01-14T10:00',
//     name: 'Lindsay Walton',
//     imageUrl:
//       'https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
//     location: 'Silverburn',
//   },
//   {
//     id: 5,
//     date: 'January 14th, 2022',
//     time: '12:00 PM',
//     datetime: '2022-01-14T12:00',
//     name: 'Courtney Henry',
//     imageUrl:
//       'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
//     location: 'The Glasgow Green',
//   },
// ]
// const days = [
//   { date: '2021-12-27' },
//   { date: '2021-12-28' },
//   { date: '2021-12-29' },
//   { date: '2021-12-30' },
//   { date: '2021-12-31' },
//   { date: '2022-01-01', isCurrentMonth: true },
//   { date: '2022-01-02', isCurrentMonth: true },
//   { date: '2022-01-03', isCurrentMonth: true },
//   { date: '2022-01-04', isCurrentMonth: true },
//   { date: '2022-01-05', isCurrentMonth: true },
//   { date: '2022-01-06', isCurrentMonth: true },
//   { date: '2022-01-07', isCurrentMonth: true },
//   { date: '2022-01-08', isCurrentMonth: true },
//   { date: '2022-01-09', isCurrentMonth: true },
//   { date: '2022-01-10', isCurrentMonth: true },
//   { date: '2022-01-11', isCurrentMonth: true },
//   { date: '2022-01-12', isCurrentMonth: true, isToday: true },
//   { date: '2022-01-13', isCurrentMonth: true },
//   { date: '2022-01-14', isCurrentMonth: true },
//   { date: '2022-01-15', isCurrentMonth: true },
//   { date: '2022-01-16', isCurrentMonth: true },
//   { date: '2022-01-17', isCurrentMonth: true },
//   { date: '2022-01-18', isCurrentMonth: true },
//   { date: '2022-01-19', isCurrentMonth: true },
//   { date: '2022-01-20', isCurrentMonth: true },
//   { date: '2022-01-21', isCurrentMonth: true },
//   { date: '2022-01-22', isCurrentMonth: true, isSelected: true },
//   { date: '2022-01-23', isCurrentMonth: true },
//   { date: '2022-01-24', isCurrentMonth: true },
//   { date: '2022-01-25', isCurrentMonth: true },
//   { date: '2022-01-26', isCurrentMonth: true },
//   { date: '2022-01-27', isCurrentMonth: true },
//   { date: '2022-01-28', isCurrentMonth: true },
//   { date: '2022-01-29', isCurrentMonth: true },
//   { date: '2022-01-30', isCurrentMonth: true },
//   { date: '2022-01-31', isCurrentMonth: true },
//   { date: '2022-02-01' },
//   { date: '2022-02-02' },
//   { date: '2022-02-03' },
//   { date: '2022-02-04' },
//   { date: '2022-02-05' },
//   { date: '2022-02-06' },
// ]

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

function classNames(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

type Meeting = RouterOutputs['meeting']['list'][number]

type FormState = {
  title: string
  scheduledFor: string
  location: string
  description: string
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const pad = (value: number) => value.toString().padStart(2, '0')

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

const formatMonthLabel = (date: Date) =>
  date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

const formatLongDate = (date: Date) =>
  date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

const formatTime = (date: Date) =>
  date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })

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
    location: '',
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
      location: meeting.location ?? '',
      description: meeting.description ?? '',
    })
    setFormError(null)
    setIsFormOpen(true)
  }

  const closeForm = () => {
    if (isSubmitting) return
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

    const location = formState.location.trim()
    const description = formState.description.trim()

    const payload = {
      title,
      scheduledFor: scheduledDate.toISOString(),
      location: location ? location : null,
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

  return (
    <div>
      <h2 className="text-base font-semibold text-gray-900">Calendar</h2>
      <p className="mt-1 text-sm text-gray-500">Select a date to view and manage meetings.</p>
      <div className="lg:grid lg:grid-cols-12 lg:gap-x-16">
        <div className="mt-10 text-center lg:col-start-8 lg:col-end-13 lg:row-start-1 lg:mt-9 xl:col-start-9">
          <div className="flex items-center text-gray-900">
            <button
              type="button"
              className="-m-1.5 flex flex-none items-center justify-center p-1.5 text-gray-400 hover:text-gray-500"
            >
              <span className="sr-only">Previous month</span>
              <ChevronLeftIcon aria-hidden="true" className="size-5" />
            </button>
            <div className="flex-auto text-sm font-semibold">January</div>
            <button
              type="button"
              className="-m-1.5 flex flex-none items-center justify-center p-1.5 text-gray-400 hover:text-gray-500"
            >
              <span className="sr-only">Next month</span>
              <ChevronRightIcon aria-hidden="true" className="size-5" />
            </button>
          </div>
          <div className="mt-6 grid grid-cols-7 text-xs/6 text-gray-500">
            <div>M</div>
            <div>T</div>
            <div>W</div>
            <div>T</div>
            <div>F</div>
            <div>S</div>
            <div>S</div>
          </div>
          <div className="isolate mt-2 grid grid-cols-7 gap-px rounded-lg bg-gray-200 text-sm shadow-sm ring-1 ring-gray-200">
            {days.map((day) => (
              <button
                key={day.date}
                type="button"
                data-is-today={day.isToday ? '' : undefined}
                data-is-selected={day.isSelected ? '' : undefined}
                data-is-current-month={day.isCurrentMonth ? '' : undefined}
                className="py-1.5 not-data-is-current-month:bg-gray-50 not-data-is-selected:not-data-is-current-month:not-data-is-today:text-gray-400 first:rounded-tl-lg last:rounded-br-lg hover:bg-gray-100 focus:z-10 data-is-current-month:bg-white not-data-is-selected:data-is-current-month:not-data-is-today:text-gray-900 data-is-current-month:hover:bg-gray-100 data-is-selected:font-semibold data-is-selected:text-white data-is-today:font-semibold data-is-today:not-data-is-selected:text-indigo-600 nth-36:rounded-bl-lg nth-7:rounded-tr-lg"
              >
                <time
                  dateTime={day.date}
                  className="mx-auto flex size-7 items-center justify-center rounded-full in-data-is-selected:not-in-data-is-today:bg-gray-900 in-data-is-selected:in-data-is-today:bg-indigo-600"
                >
                  {day.date.split('-').pop().replace(/^0/, '')}
                </time>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="mt-8 w-full rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Add event
          </button>
        </div>
        <ol className="mt-4 divide-y divide-gray-100 text-sm/6 lg:col-span-7 xl:col-span-8">
          {meetings.map((meeting) => (
            <li key={meeting.id} className="relative flex gap-x-6 py-6 xl:static">
              <img alt="" src={meeting.imageUrl} className="size-14 flex-none rounded-full" />
              <div className="flex-auto">
                <h3 className="pr-10 font-semibold text-gray-900 xl:pr-0">{meeting.name}</h3>
                <dl className="mt-2 flex flex-col text-gray-500 xl:flex-row">
                  <div className="flex items-start gap-x-3">
                    <dt className="mt-0.5">
                      <span className="sr-only">Date</span>
                      <CalendarIcon aria-hidden="true" className="size-5 text-gray-400" />
                    </dt>
                    <dd>
                      <time dateTime={meeting.datetime}>
                        {meeting.date} at {meeting.time}
                      </time>
                    </dd>
                  </div>
                  <div className="mt-2 flex items-start gap-x-3 xl:mt-0 xl:ml-3.5 xl:border-l xl:border-gray-400/50 xl:pl-3.5">
                    <dt className="mt-0.5">
                      <span className="sr-only">Location</span>
                      <MapPinIcon aria-hidden="true" className="size-5 text-gray-400" />
                    </dt>
                    <dd>{meeting.location}</dd>
                  </div>
                </dl>
              </div>
              <Menu as="div" className="absolute top-6 right-0 xl:relative xl:top-auto xl:right-auto xl:self-center">
                <MenuButton className="relative flex items-center rounded-full text-gray-500 hover:text-gray-600">
                  <span className="absolute -inset-2" />
                  <span className="sr-only">Open options</span>
                  <EllipsisHorizontalIcon aria-hidden="true" className="size-5" />
                </MenuButton>

                <MenuItems
                  transition
                  className="absolute right-0 z-10 mt-2 w-36 origin-top-right rounded-md bg-white shadow-lg outline-1 outline-black/5 transition data-closed:scale-95 data-closed:transform data-closed:opacity-0 data-enter:duration-100 data-enter:ease-out data-leave:duration-75 data-leave:ease-in"
                >
                  <div className="py-1">
                    <MenuItem>
                      <a
                        href="#"
                        className="block px-4 py-2 text-sm text-gray-700 data-focus:bg-gray-100 data-focus:text-gray-900 data-focus:outline-hidden"
                      >
                        Edit
                      </a>
                    </MenuItem>
                    <MenuItem>
                      <a
                        href="#"
                        className="block px-4 py-2 text-sm text-gray-700 data-focus:bg-gray-100 data-focus:text-gray-900 data-focus:outline-hidden"
                      >
                        Cancel
                      </a>
                    </MenuItem>
                  </div>
                </MenuItems>
              </Menu>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
