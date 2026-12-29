package com.yousef.khater.model.request;

public record TirePatchRequest(Integer width,
                               Integer aspectRatio,
                               Integer diameter,
                               String construction,
                               Integer loadIndex,
                               String speedRating,
                               Integer productionWeek,
                               Integer productionYear,
                               Long modelId) {
}
