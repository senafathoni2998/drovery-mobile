import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FadeIn } from "react-native-reanimated";
import { Animated, Button, Card, Notice, Text, TextField } from "@/components/ui";
import { colors, palette, radius, textStyles } from "@/styles/common";
import { useRating } from "@/features/delivery/hooks/useRating";

interface RateDeliverySheetProps {
  deliveryId: string;
  /** Called after a rating is successfully submitted. */
  onRated?: () => void;
}

const STARS = [1, 2, 3, 4, 5] as const;
// Graphics, not text: the green of progress marks for a chosen star, and for an empty one the
// grey of every other control. Anything lighter can hardly be seen on white.
const STAR_COLOR = palette.greenGraphic;
const STAR_EMPTY = palette.outline;
const MAX_COMMENT = 1000;

const RATING_LABEL: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Great",
  5: "Excellent",
};

/**
 * Reusable star-rating UI for a delivery. Loads any existing rating on mount —
 * once a delivery is rated it renders read-only (the owner can still revise by
 * design on the backend, but this surface keeps the captured rating intact).
 */
export function RateDeliverySheet({ deliveryId, onRated }: RateDeliverySheetProps) {
  const { rating, loading, submitting, error, submit } = useRating(deliveryId);

  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");

  const handleSubmit = async () => {
    if (stars < 1 || submitting) return;
    try {
      await submit({
        stars,
        comment: comment.trim() ? comment.trim() : undefined,
      });
      onRated?.();
    } catch {
      Alert.alert("Couldn't submit", "Something went wrong. Please try again.");
    }
  };

  if (loading) {
    return (
      <Card style={s.centered}>
        <ActivityIndicator size="small" color={colors.primary.DEFAULT} />
      </Card>
    );
  }

  // ── Already rated: read-only summary ──
  if (rating) {
    return (
      <Animated.View entering={FadeIn.duration(300)}>
        <Card>
          <Text accessibilityRole="header" style={s.title}>
            Your rating
          </Text>

          <View
            accessible
            accessibilityLabel={`${rating.stars} out of 5 stars`}
            style={s.starsRow}
          >
            {STARS.map((value) => (
              <Ionicons
                key={value}
                name={value <= rating.stars ? "star" : "star-outline"}
                size={32}
                color={value <= rating.stars ? STAR_COLOR : STAR_EMPTY}
                style={s.star}
              />
            ))}
          </View>

          <Text style={s.ratingLabel}>{RATING_LABEL[rating.stars]}</Text>

          {rating.comment ? (
            <View style={s.commentBox}>
              <Text style={s.commentText}>{rating.comment}</Text>
            </View>
          ) : null}

          <Text style={s.thanks}>Thanks for your feedback!</Text>
        </Card>
      </Animated.View>
    );
  }

  // ── Not yet rated: interactive picker ──
  return (
    <Animated.View entering={FadeIn.duration(300)}>
      <Card>
        <Text accessibilityRole="header" style={s.title}>
          Rate your delivery
        </Text>
        <Text style={s.helper}>
          How was your experience? Tap a star to rate.
        </Text>

        <View style={s.starsRow}>
          {STARS.map((value) => (
            <Pressable
              key={value}
              onPress={() => setStars(value)}
              style={s.starButton}
              accessibilityRole="button"
              accessibilityLabel={`Rate ${value} of 5`}
              accessibilityState={{ selected: value <= stars }}
            >
              <Ionicons
                name={value <= stars ? "star" : "star-outline"}
                size={32}
                color={value <= stars ? STAR_COLOR : STAR_EMPTY}
              />
            </Pressable>
          ))}
        </View>

        {stars > 0 ? <Text style={s.ratingLabel}>{RATING_LABEL[stars]}</Text> : null}

        <TextField
          containerStyle={s.comment}
          value={comment}
          onChangeText={(v) => setComment(v.slice(0, MAX_COMMENT))}
          placeholder="Add a comment (optional)"
          multiline
          maxLength={MAX_COMMENT}
          editable={!submitting}
          accessibilityLabel="Rating comment"
        />

        {error ? (
          <Notice tone="error" style={s.error}>
            {error}
          </Notice>
        ) : null}

        <Button
          label="Submit rating"
          onPress={handleSubmit}
          disabled={stars < 1}
          loading={submitting}
          style={s.submit}
        />
      </Card>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  centered: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
  },
  title: textStyles.h2,
  helper: {
    ...textStyles.small,
    marginTop: 4,
  },
  starsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
    marginTop: 12,
  },
  star: {
    marginHorizontal: 2,
  },
  starButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  ratingLabel: {
    ...textStyles.bodyStrong,
    textAlign: "center",
    marginTop: 4,
  },
  comment: {
    marginTop: 14,
  },
  error: {
    marginTop: 12,
  },
  submit: {
    marginTop: 16,
  },
  commentBox: {
    backgroundColor: colors.background,
    borderRadius: radius.note,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 12,
  },
  commentText: textStyles.body,
  thanks: {
    ...textStyles.small,
    textAlign: "center",
    marginTop: 12,
  },
});
