import MainLayout from "../_components/mainLayout";
import { CheckCircleIcon } from "@heroicons/react/20/solid";
import { auth } from "~/server/auth";
import Link from "next/link";

const tiers = [
  {
    name: "Live Speech to Text",
    id: "1",
    href: "#",
    // price: { monthly: "$9", annually: "$7" },
    description: "Convert spoken conversations into accurate, real-time transcripts during your legal meetings.",
    features: ["Automatic transcription of conversations",
      "Real-time text display during sessions",
      // "Multi-speaker recognition with timestamps",
      "Export transcripts as text files",
      "Noise reduction for clearer audio capture",],
  },
  {
    name: "Meeting Scheduler",
    id: "2",
    href: "#",
    // price: { monthly: "$19", annually: "$15" },
    description: "Easily plan, organize, and manage meetings.",
    features: [ "Create, edit, and cancel meetings directly in the dashboard",
      "Easily track meeting history"],
  },
  {
    name: "Summarised Note",
    id: "3",
    href: "#",
    // price: { monthly: "$49", annually: "$39" },
    description: "Generate concise and structured summaries from meeting transcripts with AI assistance.",
    features: [
      "Automatic summarization of long discussions",
      "Key decisions and action items extraction",
      "AI-driven context understanding for accuracy",
      "Downloadable meeting notes as text files",
    ],
  },
  {
    name: "Real time AI feedback",
    id: "4",
    href: "#",
    // price: { monthly: "$99", annually: "$79" },
    description: "Receive instant AI-powered legal and non-legal feedback during meetings.",
    features: [
      "AI identifies majoy problems as clients speak",
      "Real-time legal/non-legal suggestions for client communication improvement",
      "Integration with DeepSeek Chat feedback models",
      "Secure, confidential data processing within your session",
    ],
  },
];

export default async function TestPage() {
  const session = await auth();
  return (
    <MainLayout user={session?.user}>
      <div className="bg-white py-6 sm:py-8 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-4xl sm:text-center">
            {/* <h2 className="text-xl font-semibold text-indigo-600 dark:text-indigo-400">Introduction</h2> */}
            <p className="mt-2 text-5xl font-semibold tracking-tight text-pretty text-gray-900 sm:text-6xl sm:text-balance dark:text-white">
              Need Help On Your Legal Meeting?
            </p>
          </div>
          <p className="mx-auto mt-6 max-w-2xl text-lg font-medium text-pretty text-gray-600 sm:text-center sm:text-xl/8 dark:text-gray-400">
            We support 4 strong funcional features for you
          </p>
          <div className="mt-20 flow-root">
            <div className="isolate -mt-16 grid max-w-sm grid-cols-1 gap-y-16 divide-y divide-gray-600 sm:mx-auto lg:-mx-8 lg:mt-0 lg:max-w-none lg:grid-cols-4 lg:divide-x lg:divide-y-0 xl:-mx-4 dark:divide-white/10">
              {tiers.map((tier) => (
                <div key={tier.id} className="pt-16 lg:px-8 lg:pt-0 xl:px-14">
                  <h3 id={tier.id} className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {tier.name}
                  </h3>
                  {/* <p className="mt-6 flex items-baseline gap-x-1">
                    <span className="text-5xl font-semibold tracking-tight text-gray-900 dark:text-white">
                      {tier.price.monthly}
                    </span>
                    <span className="text-sm/6 font-semibold text-gray-600 dark:text-gray-400">/month</span>
                  </p> */}
                  
                  <p className="mt-10 text-sm/6 font-semibold text-gray-900 dark:text-white">{tier.description}</p>
                  <ul role="list" className="mt-6 space-y-3 text-sm/6 text-gray-600 dark:text-gray-300">
                    {tier.features.map((feature) => (
                      <li key={feature} className="flex gap-x-3">
                        <CheckCircleIcon
                          aria-hidden="true"
                          className="h-6 w-5 flex-none text-indigo-600 dark:text-indigo-400"
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-4xl sm:text-center">
        {session?.user && (
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-8 py-4 text-base/7 font-semibold text-white shadow-lg hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:shadow-none transition-all"
              >
                Go back to Login Page
              </Link>
               )}
      </div>
      
    </MainLayout>
  );
}
