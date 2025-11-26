"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function TransactionPage() {
  const [activeTab, setActiveTab] = useState("expenditure");
  const [month, setMonth] = useState("August 2025");
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div style={{ minHeight: "100vh", background: "#111827" }}>
      <div style={{ margin: 12 }}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full">
          {/* Expenditure Section */}
          <Card className="bg-[#0f2a28] border border-gray-700 rounded-md h-full overflow-auto">
            <Tabs defaultValue="expenditure" onValueChange={setActiveTab}>
              <TabsList className="w-full grid grid-cols-2 bg-[#0f2a28] rounded-none sticky top-0 z-10">
                <TabsTrigger
                  value="expenditure"
                  className="data-[state=active]:bg-[#1a7a74] data-[state=active]:text-white rounded-none py-2 text-sm"
                >
                  Expenditure
                </TabsTrigger>
                <TabsTrigger
                  value="income"
                  className="data-[state=active]:bg-[#1a7a74] data-[state=active]:text-white rounded-none py-2 text-sm"
                >
                  Income
                </TabsTrigger>
              </TabsList>

              <TabsContent value="expenditure" className="m-0">
                <div className="p-3 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="relative w-32">
                      <Select defaultValue="Expenditure Type">
                        <SelectTrigger className="w-full bg-white text-black py-1 px-2 rounded text-xs h-7">
                          <SelectValue placeholder="Expenditure Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Expenditure Type">
                            Expenditure Type
                          </SelectItem>
                          <SelectItem value="Staff Salaries">
                            Staff Salaries
                          </SelectItem>
                          <SelectItem value="Utilities">Utilities</SelectItem>
                          <SelectItem value="Supplies">Supplies</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button className="bg-[#1a7a74] hover:bg-[#156660] flex items-center gap-1 text-xs py-1 h-7 px-2">
                    <span>+</span> Add Expenditure
                  </Button>
                </div>

                {/* Expenditure Form */}
                <div className="bg-[#a8d8f0] p-3">
                  <div className="mb-3">
                    <div className="text-black mb-1 text-xs">
                      Expenditure Type
                    </div>
                    <div className="flex gap-2 mb-2">
                      <Input
                        type="text"
                        defaultValue="Electricity Bill June"
                        className="flex-1 p-1 bg-gray-200 rounded text-black text-xs h-7"
                      />
                      <div className="flex items-center gap-1">
                        <span className="text-black text-xs">₹</span>
                        <Input
                          type="text"
                          defaultValue="3537.89"
                          className="w-20 p-1 bg-gray-200 rounded text-black text-xs h-7"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        type="text"
                        className="flex-1 p-1 bg-gray-200 rounded text-black text-xs h-7"
                      />
                      <div className="flex items-center gap-1">
                        <span className="text-black text-xs">₹</span>
                        <Input
                          type="text"
                          className="w-20 p-1 bg-gray-200 rounded text-black text-xs h-7"
                        />
                      </div>
                      <Button
                        size="sm"
                        className="bg-[#1a7a74] hover:bg-[#156660] rounded-full h-6 w-6 p-0 text-xs"
                      >
                        +
                      </Button>
                    </div>
                  </div>

                  <div className="flex justify-center gap-3">
                    <Button className="bg-green-500 hover:bg-green-600 px-4 py-1 h-7 text-xs">
                      Save
                    </Button>
                    <Button className="bg-red-500 hover:bg-red-600 px-4 py-1 h-7 text-xs">
                      Delete
                    </Button>
                  </div>
                </div>

                {/* Recent Expenditures */}
                <div className="p-3">
                  <h3 className="text-white mb-1 text-xs font-medium">
                    Recent Expenditures
                  </h3>
                  <div className="space-y-1">
                    {[1, 2, 3].map((item) => (
                      <div
                        key={item}
                        className="flex justify-between items-center text-[10px] bg-[#0f2a28] p-1 border border-gray-700 rounded"
                      >
                        <span className="text-gray-300">Date</span>
                        <span className="text-gray-300">Id #2786</span>
                        <span className="text-gray-300">
                          Facility Maintenance & Utilities
                        </span>
                        <span className="text-gray-300">₹ 100000.00</span>
                        <span className="text-gray-300">Open</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Combined Summary and Categories Section */}
                <div className="px-3 pb-3">
                  {/* Month and Overall Cards */}
                  <div className="flex gap-3 mb-3">
                    <div className="relative w-28 mb-2">
                      <Select defaultValue="August 2025">
                        <SelectTrigger className="w-full bg-white text-black py-1 px-2 rounded text-xs h-7">
                          <SelectValue placeholder="August 2025" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="August 2025">
                            August 2025
                          </SelectItem>
                          <SelectItem value="September 2025">
                            September 2025
                          </SelectItem>
                          <SelectItem value="October 2025">
                            October 2025
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-3">
                    {/* Month Expenditure Card */}
                    <div className="bg-[#1a7a74] p-3 rounded-md">
                      <div className="text-white text-xs">
                        Month Expenditure
                      </div>
                      <div className="text-white text-xl font-bold">
                        ₹ 2,67,319
                      </div>
                    </div>

                    {/* Overall Expenditure Card */}
                    <div className="bg-[#1a7a74] p-3 rounded-md">
                      <div className="text-white text-xs">
                        Overall Expenditure
                      </div>
                      <div className="text-white text-xl font-bold">
                        ₹ 2,67,319
                      </div>
                    </div>
                  </div>

                  {/* Expenditure Categories */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      "Staff Salaries & Benefits",
                      "Classroom & Learning Materials",
                      "Technology & Software",
                      "Examination & Assessment Costs",
                      "Extracurricular Activities & Events",
                      "Security & Emergency",
                      "Transport & Logistics",
                      "Marketing & Admissions",
                      "Infrastructure Development",
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="flex flex-col justify-between bg-white text-black text-[10px] p-2 rounded"
                      >
                        <span className="mb-1 font-medium">{item}</span>
                        <span className="text-right font-bold">
                          ₹{" "}
                          {i === 0
                            ? "100000.00"
                            : i === 1
                            ? "20000.00"
                            : i === 2
                            ? "4000.00"
                            : i === 3
                            ? "7000.00"
                            : i === 4
                            ? "9000.00"
                            : i === 5
                            ? "25000.00"
                            : i === 6
                            ? "11000.00"
                            : i === 7
                            ? "8900.00"
                            : "98700.00"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="income" className="m-0">
                <div className="p-6 text-center text-white">
                  <p>Income tab content will be implemented here.</p>
                </div>
              </TabsContent>
            </Tabs>
          </Card>

          {/* History Section */}
          <Card className="bg-[#0f2a28] border border-gray-700 rounded-md h-full overflow-hidden flex flex-col">
            <div className="bg-[#1a7a74] p-2 text-white text-sm">History</div>

            <div className="p-3 flex flex-col flex-1">
              <div className="flex justify-between items-center mb-3">
                <div className="relative w-28">
                  <Select defaultValue="August 2025" onValueChange={setMonth}>
                    <SelectTrigger className="w-full bg-white text-black py-1 px-2 rounded text-xs h-7">
                      <SelectValue placeholder="August 2025" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="August 2025">August 2025</SelectItem>
                      <SelectItem value="September 2025">
                        September 2025
                      </SelectItem>
                      <SelectItem value="October 2025">October 2025</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="relative">
                  <Input
                    type="text"
                    placeholder="Search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-6 pr-2 py-1 rounded bg-gray-900 text-white border border-gray-700 text-xs w-32 h-7"
                  />
                  <svg
                    className="absolute inset-y-0 left-0 flex items-center pl-1 h-3 w-3 text-gray-500 mt-[6px] ml-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>
              </div>

              <div className="flex items-center gap-3 mb-3 text-xs">
                <div className="flex items-center gap-1">
                  <Checkbox id="all" className="h-3 w-3" />
                  <Label htmlFor="all" className="text-white">
                    All
                  </Label>
                </div>

                <div className="flex items-center gap-1">
                  <Checkbox id="expenditure" className="h-3 w-3" />
                  <Label htmlFor="expenditure" className="text-white">
                    Expenditure
                  </Label>
                  <span className="bg-blue-500 rounded-full h-3 w-3"></span>
                </div>

                <div className="flex items-center gap-1">
                  <Checkbox id="income" className="h-3 w-3" />
                  <Label htmlFor="income" className="text-white">
                    Income
                  </Label>
                  <span className="bg-purple-500 rounded-full h-3 w-3"></span>
                </div>
              </div>

              {/* Transaction History with Visible Scrollbar - Limited to 15 cells initially */}
              <div
                className="overflow-y-scroll flex-1 pr-2 h-[250px] border border-gray-600 rounded"
                style={{
                  scrollbarWidth: "thin",
                  scrollbarColor: "#4a5568 #1a202c",
                }}
              >
                <div className="bg-gray-200 p-1 text-center text-black font-medium text-xs sticky top-0 z-10">
                  {month}
                </div>

                {[
                  { type: "Staff Salaries & Benefits", color: "bg-blue-300" },
                  { type: "Salary", color: "bg-blue-300" },
                  { type: "School Fee", color: "bg-purple-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "Registrations", color: "bg-purple-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "School Fee", color: "bg-purple-300" },
                  { type: "Transport & Logistics", color: "bg-blue-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className={`flex justify-between items-center text-[10px] ${item.color} p-1 border-b border-gray-300 hover:brightness-95`}
                  >
                    <span className="text-gray-700 font-medium">Date</span>
                    <span className="text-gray-700 font-medium">Id #2786</span>
                    <span className="text-gray-700 font-medium">
                      {item.type}
                    </span>
                    <span className="text-gray-700 font-medium">
                      ₹ 100000.00
                    </span>
                    <span className="text-gray-700 font-medium">Open</span>
                  </div>
                ))}

                <div className="bg-gray-200 p-1 text-center text-black font-medium text-xs sticky top-0 z-10">
                  September 2025
                </div>

                {[
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "Bus Fee", color: "bg-purple-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "Stationary", color: "bg-purple-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "Bus Fee", color: "bg-purple-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "Stationary", color: "bg-purple-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "Bus Fee", color: "bg-purple-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "Stationary", color: "bg-purple-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "Bus Fee", color: "bg-purple-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "Stationary", color: "bg-purple-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "Bus Fee", color: "bg-purple-300" },
                  {
                    type: "Facility Maintenance & Utilities",
                    color: "bg-blue-300",
                  },
                  { type: "Stationary", color: "bg-purple-300" },
                ].map((item, i) => (
                  <div
                    key={i}
                    className={`flex justify-between items-center text-[10px] ${item.color} p-1 border-b border-gray-300 hover:brightness-95`}
                  >
                    <span className="text-gray-700 font-medium">Date</span>
                    <span className="text-gray-700 font-medium">Id #2786</span>
                    <span className="text-gray-700 font-medium">
                      {item.type}
                    </span>
                    <span className="text-gray-700 font-medium">
                      ₹ 100000.00
                    </span>
                    <span className="text-gray-700 font-medium">Open</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
