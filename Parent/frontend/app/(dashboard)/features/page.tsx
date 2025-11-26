import Link from "next/link"
import { ArrowLeft, Check } from "lucide-react"

export default function FeaturesPage() {
  const features = [
    "Server-side rendering",
    "Static site generation",
    "Incremental static regeneration",
    "API routes",
    "File-based routing",
    "Built-in CSS and Sass support",
    "Fast refresh",
    "Image optimization",
    "Internationalization",
    "TypeScript support",
    "Environment variables",
    "Zero configuration",
  ]

  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1">
        <section className="py-12 md:py-24 lg:py-32">
          <div className="container px-4 mx-auto md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">Next.js Features</h1>
                <p className="max-w-[700px] text-gray-500 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed mx-auto">
                  Discover the powerful features that make Next.js the preferred React framework for production.
                </p>
              </div>
              <div className="mx-auto max-w-3xl">
                <ul className="grid gap-4 mt-8 md:grid-cols-2">
                  {features.map((feature, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <Check className="w-5 h-5 text-green-500" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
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
