import apiClient from "./api-client"

// Interface for Event data received from backend
export interface Event {
  id: number
  eventdate: string // ISO date string e.g., "2025-06-03"
  time: string | null // ISO time string e.g., "10:00:00" or null
  eventtitle: string
  description: string | null
  createddate: string // ISO date string
  created_timestamp: string // ISO datetime string
}

// Interface for creating a new event
export interface EventCreatePayload {
  eventdate: string // ISO date string
  time?: string | null // ISO time string or null
  eventtitle: string
  description?: string | null
}

// Interface for updating an event
export interface EventUpdatePayload {
  eventdate?: string
  time?: string | null
  eventtitle?: string
  description?: string | null
}

// Params for fetching events
export interface GetEventsParams {
  start_date?: string // ISO date string
  end_date?: string // ISO date string
  upcoming_limit?: number
}

const eventService = {
  async getEvents(params?: GetEventsParams): Promise<Event[]> {
    const response = await apiClient.get<Event[]>("/api/v1/events/", { params })
    return response.data
  },

  async getEventById(eventId: number): Promise<Event> {
    const response = await apiClient.get<Event>(`/api/v1/events/${eventId}`)
    return response.data
  },

  async createEvent(payload: EventCreatePayload): Promise<Event> {
    const response = await apiClient.post<Event>("/api/v1/events/", payload)
    return response.data
  },

  async updateEvent(eventId: number, payload: EventUpdatePayload): Promise<Event> {
    const response = await apiClient.put<Event>(`/api/v1/events/${eventId}`, payload)
    return response.data
  },

  async deleteEvent(eventId: number): Promise<void> {
    await apiClient.delete(`/api/v1/events/${eventId}`)
  },
}

export default eventService
