"use client"

import { useState, useEffect } from "react"
import { AlertTriangle, CreditCard, CheckCircle, Clock, TrendingUp, Calendar } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import StudentService from "@/lib/api/student-service"
import apiClient from "@/lib/api/api-client"

interface FeeInfo {
  student_id: string
  student_name: string
  has_fee_alert: boolean
  fee_by_term: {
    [key: string]: {
      term: string
      total_fee: number
      paid: number
      pending: number
      updated_date: string | null
    }
  }
  summary: {
    total_fee: number
    total_paid: number
    total_pending: number
    payment_percentage: number
  }
}

export default function FeeInfoPage() {
  const [feeInfo, setFeeInfo] = useState<FeeInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchFeeInfo()
  }, [])

  const fetchFeeInfo = async () => {
    try {
      setLoading(true)
      setError(null)

      const selectedStudent = StudentService.getSelectedStudent()
      if (!selectedStudent) {
        setError("No student selected. Please select a student first.")
        return
      }

      const response = await apiClient.get(`/api/v1/parent/fee-info/${selectedStudent.studentid}`)
      setFeeInfo(response.data)
    } catch (error: any) {
      console.error("Error fetching fee info:", error)
      setError("Failed to load fee information. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const getTermDisplayName = (term: string) => {
    const termMap: { [key: string]: string } = {
      term1: "Term 1",
      term2: "Term 2",
      term3: "Term 3",
    }
    return termMap[term] || term
  }

  const getPaymentStatus = (paid: number, total: number) => {
    if (total === 0) return { status: "No Fee", color: "bg-gray-500" }
    if (paid >= total) return { status: "Paid", color: "bg-green-500" }
    if (paid > 0) return { status: "Partial", color: "bg-yellow-500" }
    return { status: "Pending", color: "bg-red-500" }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white text-lg">Loading fee information...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-red-400 text-lg">{error}</div>
      </div>
    )
  }

  if (!feeInfo) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white text-lg">No fee information available</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Fee Information</h1>
            <p className="text-gray-400 mt-1">Student: {feeInfo.student_name}</p>
          </div>
          <div className="flex items-center gap-2">
            <CreditCard className="w-8 h-8 text-[#0199FF]" />
          </div>
        </div>

        {/* Fee Alert */}
        {feeInfo.has_fee_alert && (
          <Alert className="border-red-500 bg-red-500/10">
            <AlertTriangle className="h-4 w-4 text-red-500" />
            <AlertDescription className="text-red-400 font-medium">
              You have got a fee payment alert from the school management. Please clear all the dues ASAP!
            </AlertDescription>
          </Alert>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-[#0a1525] border-blue-900">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-blue-400 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Total Fee
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">₹{feeInfo.summary.total_fee.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card className="bg-[#0a1525] border-green-900">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-green-400 flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Total Paid
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">₹{feeInfo.summary.total_paid.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card className="bg-[#0a1525] border-red-900">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-red-400 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Total Pending
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">₹{feeInfo.summary.total_pending.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card className="bg-[#0a1525] border-purple-900">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-purple-400 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Payment %
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{feeInfo.summary.payment_percentage}%</div>
            </CardContent>
          </Card>
        </div>

        {/* Term-wise Fee Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Object.values(feeInfo.fee_by_term)
            .sort((a, b) => a.term.localeCompare(b.term))
            .map((termFee) => {
              const paymentStatus = getPaymentStatus(termFee.paid, termFee.total_fee)
              const paymentPercentage = termFee.total_fee > 0 ? (termFee.paid / termFee.total_fee) * 100 : 0

              return (
                <Card
                  key={termFee.term}
                  className="bg-[#0a1525] border-blue-900 hover:border-[#0199FF] transition-colors"
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xl text-white">{getTermDisplayName(termFee.term)}</CardTitle>
                      <Badge className={`${paymentStatus.color} text-white`}>{paymentStatus.status}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Fee Breakdown */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Total Fee:</span>
                        <span className="text-white font-semibold">₹{termFee.total_fee.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Paid:</span>
                        <span className="text-green-400 font-semibold">₹{termFee.paid.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Pending:</span>
                        <span className="text-red-400 font-semibold">₹{termFee.pending.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    {termFee.total_fee > 0 && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Payment Progress</span>
                          <span className="text-white">{paymentPercentage.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(paymentPercentage, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    )}

                    {/* Last Updated */}
                    {termFee.updated_date && (
                      <div className="flex items-center gap-2 text-xs text-gray-500 pt-2 border-t border-gray-700">
                        <Calendar className="w-3 h-3" />
                        Last updated: {termFee.updated_date}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
        </div>

        {/* Additional Info */}
        <Card className="bg-[#0a1525] border-blue-900">
          <CardHeader>
            <CardTitle className="text-white">Payment Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-300">
              <div>
                <h4 className="font-semibold text-white mb-2">Payment Guidelines:</h4>
                <ul className="space-y-1">
                  <li>• Fee payments are due at the beginning of each term</li>
                  <li>• Late payments may incur additional charges</li>
                  <li>• Contact the school office for payment assistance</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-2">Contact Information:</h4>
                <ul className="space-y-1">
                  <li>• School Office: +91 XXXXX XXXXX</li>
                  <li>• Accounts Department: accounts@school.edu</li>
                  <li>• Office Hours: 9:00 AM - 4:00 PM</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
