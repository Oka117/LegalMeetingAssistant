'use client'

import { useState } from 'react'
import { type ReactNode } from 'react'
import { usePathname } from "next/navigation";
import { Dialog, DialogBackdrop, DialogPanel, TransitionChild } from '@headlessui/react'
import {
  Bars3Icon,
  CalendarIcon,
  FolderIcon,
  HomeIcon,
  XMarkIcon,
  MicrophoneIcon,
  FolderOpenIcon,
} from '@heroicons/react/24/outline'
import styles from './mainLayout.module.css'
const navigation = [
  { name: 'Home', href: '/testPage', icon: HomeIcon},
  { name: 'Calendar', href: '/calendar', icon: CalendarIcon},
  { name: 'Meeting', href: '#', icon: FolderIcon,
     children: [
      { name: 'Transcripts',  href: '/meeting',  icon: MicrophoneIcon },
      // { name: 'Summary',   href: '#',   icon: FolderIcon },
    ],
  },
]
// const teams = [
//   { id: 1, name: 'Lawyers', href: '#', initial: 'L', current: false },
//   { id: 2, name: 'Clients', href: '#', initial: 'C', current: false },
//   { id: 3, name: 'IT Team', href: '#', initial: 'I', current: false },
// ]

type matchMode = 'exact' | 'prefix';

const normalizePath = (input: string): string => {
  const pathOnly = input.split("#")[0].split("?")[0];
  const trimmedPath = pathOnly.replace(/\/+$/, "");
  return trimmedPath === "" ? "/" : trimmedPath;
};

function classNames(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

// for fetch user data
type UserLite = { name?: string | null; image?: string | null };

export default function MainLayout({ children, user }: { children: ReactNode; user?:UserLite; }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const rawPathname = usePathname() ?? "/";
  const pathname = normalizePath(rawPathname);

  const isCurrent = (href: string, mode: matchMode = "prefix"): boolean => {
    const target = normalizePath(href);

    // Exact-only comparison
    if (mode === "exact") return pathname === target;

    // Prefix mode: keep home exact; others allow nested segments
    if (target === "/") return pathname === "/";
    return pathname === target || pathname.startsWith(`${target}/`);
  };

  function isAnyChildActive(children?: { href: string }[]): boolean {
    if (!children || children.length === 0) return false;
    for (const child of children) {
      if (isCurrent(child.href)) {
        return true; 
      }
    }
    return false;
  }

  const meetingItem = navigation.find(n => n.name === 'Meeting'); 
  const [meetingOpen, setMeetingOpen] = useState<boolean>(() => isAnyChildActive(meetingItem?.children));

  return (
    <>
      <div>
        <Dialog open={sidebarOpen} onClose={setSidebarOpen} className={"relative z-50 lg:hidden"}>
          <DialogBackdrop
            transition
            className={styles.dialogBackup}
          />

          <div className="fixed inset-0 flex">
            <DialogPanel
              transition
              className={styles.dialogPanel}
            >
              <TransitionChild>
                <div className={styles.transitionChild}>
                  <button type="button" onClick={() => setSidebarOpen(false)} className="-m-2.5 p-2.5">
                    <span className="sr-only">Close sidebar</span>
                    <XMarkIcon aria-hidden="true" className="size-6 text-white" />
                  </button>
                </div>
              </TransitionChild>

              {/* Mutable Sidebar component*/}
              <div className={styles.desktopSidebarMutable}>
                <div className="relative flex h-16 shrink-0 items-center">
                  <img
                    alt="Company"
                    src="https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Logo-unisa-portrait-blue.svg/330px-Logo-unisa-portrait-blue.svg.png?20220227073623"
                    className={styles.logoLight}
                  />
                  <img
                    alt="Company"
                    src="https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Logo-unisa-portrait-blue.svg/330px-Logo-unisa-portrait-blue.svg.png?20220227073623"
                    className={styles.logoDark}
                  />
                </div>

                {/* Mutable Sidebar Icon*/}
                <nav className={styles.navFlexCol}>
                  <ul role="list" className={styles.naviListFlex}>
                    <li>
                      <ul role="list" className={styles.navList}>
                        {navigation.map((item) => {
                          const hasChildren = !!(item as any).children?.length;
                          const active = isCurrent(item.href) || isAnyChildActive((item as any).children);

                          if (!hasChildren) {
                            return (
                              <li key={item.name}>
                            <a
                              href={item.href}
                              className={classNames(
                                isCurrent(item.href)
                                  ? styles.navLinkActive
                                  : styles.navLink
                              )}
                            >
                              <item.icon aria-hidden="true" className={styles.icon} />
                              {item.name}
                            </a>
                          </li>
                            )
                          }
                          const children = (item as any).children as Array<{ name: string; href: string; icon: any }>;
                          return (
                            <li key={item.name}>
                              <button type="button"
                              className={classNames(active? styles.navLinkActive: styles.navLink)}
                              onClick={() => {setMeetingOpen(s=> !s);}}
                              aria-expanded={meetingOpen}
                              style = {{width: '100%', textAlign: 'left'}}
                              >
                                <item.icon aria-hidden="true" className={styles.icon} />
                                {item.name}
                                {meetingOpen ? (
                                  <FolderOpenIcon aria-hidden="true" className={styles.folderOpenIcon} />
                                ) : (
                                  <FolderIcon aria-hidden="true" className={styles.folderOpenIcon} />
                                ) }
                              </button>
                              {meetingOpen && ( 
                                <ul className={styles.subNavList}>
                                  {children.map((child) => {
                                    const childActive = isCurrent(child.href);
                                    return (
                                      <li key={child.name}>
                                        <a
                                          href={child.href}
                                          className={childActive ? styles.subNavLinkActive : styles.subNavLink}
                                          onClick={() => {
                                            setSidebarOpen(false);
                                          }}
                                        >
                                          <child.icon aria-hidden="true" className={styles.iconSm} />
                                          {child.name}
                                        </a>
                                      </li>
                                    )
                                  }
                                  )}
                                </ul>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    </li>
                    {/* <li>
                      <div className={styles.navSectionTitle}>Teams</div>
                      <ul role="list" className={styles.navList}>
                        {teams.map((team) => (
                          <li key={team.name}>
                            <a
                              href={team.href}
                              className={classNames(
                                team.current
                                  ? styles.teamLinkActive 
                                  : styles.teamLink
                              )}
                            >
                              <span className={styles.teamBadge}>
                                {team.initial}
                              </span>
                              <span className="truncate">{team.name}</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </li> */}
                  </ul>
                </nav>
              </div>
            </DialogPanel>
          </div>
        </Dialog>

        {/* Static sidebar for desktop */}
        <div className={styles.desktopSidebar}>
          {/* Static Sidebar component*/}
          <div className={styles.desktopSidebarInner}>
            <div className="flex h-16 shrink-0 items-center">
              <img
                alt="Unisa"
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Logo-unisa-portrait-blue.svg/330px-Logo-unisa-portrait-blue.svg.png?20220227073623"
                className={styles.logoDark}
              />
              <img
                alt="Unisa"
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Logo-unisa-portrait-blue.svg/330px-Logo-unisa-portrait-blue.svg.png?20220227073623"
                className={styles.logoLight}
              />
            </div>    
            <nav className="flex flex-1 flex-col">  {/* {styles.navFlexCol} not same view. Need more fix */}
              <ul role="list" className={styles.naviListFlex}>
                <li>
                  <ul role="list" className={styles.navList}>
                    {navigation.map((item) => {
                          const hasChildren = !!(item as any).children?.length;
                          const active = isCurrent(item.href) || isAnyChildActive((item as any).children);

                          if (!hasChildren) {
                            return (
                              <li key={item.name}>
                            <a
                              href={item.href}
                              className={classNames(
                                isCurrent(item.href)
                                  ? styles.navLinkActive
                                  : styles.navLink
                              )}
                            >
                              <item.icon aria-hidden="true" className={styles.icon} />
                              {item.name}
                            </a>
                          </li>
                            )
                          }
                          const children = (item as any).children as Array<{ name: string; href: string; icon: any }>;
                          return (
                            <li key={item.name}>
                              <button type="button"
                              className={classNames(active? styles.navLinkActive: styles.navLink)}
                              onClick={() => {setMeetingOpen(s=> !s);}}
                              aria-expanded={meetingOpen}
                              style = {{width: '100%', textAlign: 'left'}}
                              >
                                <item.icon aria-hidden="true" className={styles.icon} />
                                {item.name}
                                {meetingOpen ? (
                                  <FolderOpenIcon aria-hidden="true" className={styles.folderOpenIcon} />
                                ) : (
                                  <FolderIcon aria-hidden="true" className={styles.folderOpenIcon} />
                                ) }
                              </button>
                              {meetingOpen && ( 
                                <ul className={styles.subNavList}>
                                  {children.map((child) => {
                                    const childActive = isCurrent(child.href);
                                    return (
                                      <li key={child.name}>
                                        <a
                                          href={child.href}
                                          className={childActive ? styles.subNavLinkActive : styles.subNavLink}
                                          onClick={() => {
                                            setSidebarOpen(false);
                                          }}
                                        >
                                          <child.icon aria-hidden="true" className={styles.iconSm} />
                                          {child.name}
                                        </a>
                                      </li>
                                    )
                                  }
                                  )}
                                </ul>
                              )}
                            </li>
                          )
                        })}
                    {/* {navigation.map((item) => (
                      <li key={item.name}>
                        <a
                          href={item.href}
                          className={classNames(
                            isCurrent(item.href) ? styles.navLinkActive : styles.navLink,
                          )}
                        >
                          <item.icon aria-hidden="true" className={styles.icon} />
                          {item.name}
                        </a>
                      </li>
                    ))} old bar icon*/}
                  </ul>
                </li>
                {/* <li>
                  <div className={styles.navSectionTitle}>Teams</div>
                  <ul role="list" className="-mx-2 mt-2 space-y-1">
                    {teams.map((team) => (
                      <li key={team.name}>
                        <a
                          href={team.href}
                          className={classNames(
                            team.current ? styles.teamLinkActive 
                            : styles.teamLink,
                          )}
                        >
                          <span className={styles.teamBadge}>
                            {team.initial}
                          </span>
                          <span className="truncate">{team.name}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </li> */}
                <li className="-mx-6 mt-auto">
                  <a
                    href="#"
                    className={styles.profileLink}
                  >
                    <img
                      alt=""
                      src={user?.image ?? "https://images.withthewill.net/digimonyoutube_august9_2024.jpg"}
                      className={styles.profileAvatar}
                    />
                    <span className="sr-only">Your profile</span>
                    <span aria-hidden="true">{user?.name ?? "test user"}</span>
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className={styles.mutableTopbar}>
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className={styles.menuButton}
          >
            <span className="sr-only">Open sidebar</span>
            <Bars3Icon aria-hidden="true" className="size-6" />
          </button>
          <div className="flex-1 text-sm/6 font-semibold text-white">Dashboard</div>
          <a href="#">
            <span className="sr-only">Your profile</span>
            <img
              alt=""
              src={user?.image ?? "https://images.withthewill.net/digimonyoutube_august9_2024.jpg"}
              className={styles.profileAvatar}
            />
          </a>
        </div>

        <main className={styles.main}>
          <div className={styles.mainInner}>{children}</div>
        </main>
      </div>
    </>
  )
}
