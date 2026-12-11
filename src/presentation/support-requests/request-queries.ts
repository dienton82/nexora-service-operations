import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { RequestListQuery } from '../../domain/support-requests/request-list'
import type { UpdateRequest } from '../../domain/support-requests/support-request'
import { useRequestServices } from './request-context'

export const listQueryKey = ['support-requests', 'list'] as const
const detailQueryKey = (id: string) => ['support-requests', 'detail', id] as const

export function useRequestList(query: RequestListQuery) {
  const { requests } = useRequestServices()
  return useQuery({
    queryKey: [...listQueryKey, query],
    queryFn: ({ signal }) => requests.list(query, signal),
    placeholderData: keepPreviousData,
  })
}

export function useRequestDetail(id: string) {
  const { requests } = useRequestServices()
  return useQuery({
    queryKey: detailQueryKey(id),
    queryFn: ({ signal }) => requests.get(id, signal),
  })
}

export function useCreateRequest() {
  const { requests } = useRequestServices()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: requests.create,
    onSuccess: (request) => {
      queryClient.setQueryData(detailQueryKey(request.id), request)
      void queryClient.invalidateQueries({ queryKey: listQueryKey })
    },
  })
}

export function useUpdateRequest(id: string) {
  const { requests } = useRequestServices()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateRequest) => requests.update(id, input),
    onSuccess: async (request) => {
      await queryClient.cancelQueries({ queryKey: detailQueryKey(id) })
      queryClient.setQueryData(detailQueryKey(id), request)
      void queryClient.invalidateQueries({ queryKey: listQueryKey })
    },
  })
}
