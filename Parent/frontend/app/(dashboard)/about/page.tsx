import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export default function AboutPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1">
        <section className="py-12 md:py-24 lg:py-32">
          <div className="container px-4 mx-auto md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">About Next.js</h1>
                <p className="max-w-[700px] text-gray-500 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed mx-auto">
                  Next.js is a React framework that enables functionality such as server-side rendering and generating
                  static websites.
                </p>
              </div>
              <div className="mx-auto max-w-3xl space-y-4 text-left">
                <p>
                  Next.js gives you the best developer experience with all the features you need for production: hybrid
                  static & server rendering, TypeScript support, smart bundling, route pre-fetching, and more. No config
                  needed.
                </p>
                <p>
                  Created by Vercel, Next.js is used by some of the world's largest companies including Netflix, GitHub,
                  Uber, Ticketmaster, and Starbucks.
                </p>
                <p>
                  Next.js is open source and has a thriving community of developers contributing to its growth and
                  improvement.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium transition-colors border rounded-md hover:bg-gray-100 mt-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
