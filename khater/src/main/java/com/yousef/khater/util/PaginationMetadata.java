package com.yousef.khater.util;

import org.springframework.data.domain.Page;

public class PaginationMetadata
{
	private int page;
	private int size;
	private long totalCount;
	private int totalPages;
	private boolean lastPage;
	private boolean firstPage;
	private boolean hasNext;
	private boolean hasPrevious;


	public PaginationMetadata(int page, int size, long totalCount, int totalPages, boolean lastPage, boolean firstPage,
	                          boolean hasNext, boolean hasPrevious) {
		this.page = page;
		this.size = size;
		this.totalCount = totalCount;
		this.totalPages = totalPages;
		this.lastPage = !lastPage;
		this.firstPage = !firstPage;
		this.hasNext = hasNext;
		this.hasPrevious = hasPrevious;
	}

	public static PaginationMetadata fillMetadata(Page dataList ) {
		PaginationMetadata metadata = new PaginationMetadata(
				dataList.getNumber(),
				dataList.getSize(),
				dataList.getTotalElements(),
				dataList.getTotalPages(),
				dataList.hasNext(),
				dataList.hasPrevious(),
				dataList.hasNext(),
				dataList.hasPrevious()
		);
		return metadata;
	}


	public int getPage() {
		return page;
	}

	public void setPage(int page) {
		this.page = page;
	}

	public int getSize() {
		return size;
	}

	public void setSize(int size) {
		this.size = size;
	}

	public long getTotalCount() {
		return totalCount;
	}

	public void setTotalCount(long totalCount) {
		this.totalCount = totalCount;
	}

	public int getTotalPages() {
		return totalPages;
	}

	public void setTotalPages(int totalPages) {
		this.totalPages = totalPages;
	}

	public boolean isLastPage() {
		return lastPage;
	}

	public void setLastPage(boolean lastPage) {
		this.lastPage = lastPage;
	}

	public boolean isFirstPage() {
		return firstPage;
	}

	public void setFirstPage(boolean firstPage) {
		this.firstPage = firstPage;
	}

	public boolean isHasNext() {
		return hasNext;
	}

	public void setHasNext(boolean hasNext) {
		this.hasNext = hasNext;
	}

	public boolean isHasPrevious() {
		return hasPrevious;
	}

	public void setHasPrevious(boolean hasPrevious) {
		this.hasPrevious = hasPrevious;
	}


}

